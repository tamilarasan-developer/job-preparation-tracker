from datetime import date
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from tracker.models import MonthlyAssessment, StudyTask, WeeklyAssessment


class AssessmentsAndAnalyticsTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data")

    def setUp(self):
        reg = self.client.post(
            reverse("auth-register"),
            {
                "username": "analyst",
                "email": "analyst@example.com",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
            },
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}")

    def test_dashboard_metrics_and_overdue_revisions(self):
        # Complete all 4 tasks on Dec 15, 2026
        day1_tasks = StudyTask.objects.filter(daily_plan__date=date(2026, 12, 15))
        for t in day1_tasks:
            self.client.post(
                reverse("task-toggle-completion", kwargs={"task_id": t.id}),
                {"is_completed": True, "completed_date": "2026-12-15"},
                format="json",
            )

        # Complete 1 task on Dec 16, 2026 to verify 2-day streak
        day2_dsa = StudyTask.objects.filter(
            daily_plan__date=date(2026, 12, 16), subject__slug="dsa"
        ).first()
        self.client.post(
            reverse("task-toggle-completion", kwargs={"task_id": day2_dsa.id}),
            {"is_completed": True, "completed_date": "2026-12-16"},
            format="json",
        )

        # Query dashboard on Dec 16 -> streak=2, today_completed_minutes=60
        dash = self.client.get(reverse("dashboard"), {"date": "2026-12-16"})
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["prep_day_number"], 2)
        self.assertEqual(dash.data["current_streak"], 2)
        self.assertEqual(dash.data["today_completed_minutes"], 60)
        self.assertEqual(dash.data["completed_tasks"], 5)
        self.assertEqual(dash.data["due_today_revisions_count"], 4)

        # Query dashboard on Dec 17 -> Dec 16 (yesterday) has 3 missed, Dec 15 has 0 missed
        dash17 = self.client.get(reverse("dashboard"), {"date": "2026-12-17"})
        self.assertEqual(dash17.status_code, status.HTTP_200_OK)
        self.assertEqual(dash17.data["missed_yesterday_count"], 3)
        self.assertEqual(dash17.data["missed_past_tasks_count"], 3)
        cal_resp = self.client.get(
            reverse("calendar-month"), {"month": "2026-12", "today": "2026-12-17"}
        )
        self.assertEqual(cal_resp.status_code, status.HTTP_200_OK)
        day15 = next(d for d in cal_resp.data["days"] if d["date"] == "2026-12-15")
        day16 = next(d for d in cal_resp.data["days"] if d["date"] == "2026-12-16")
        self.assertEqual(day15["day_status"], "completed")
        self.assertEqual(day16["day_status"], "missed")
        self.assertEqual(day16["missed_count"], 3)

        # On Dec 20, the Dec 16 (+1) and Dec 18 (+3) revisions from Dec 15 are overdue
        revs = self.client.get(reverse("revisions-list"), {"date": "2026-12-20"})
        self.assertEqual(revs.status_code, status.HTTP_200_OK)
        self.assertGreater(revs.data["counts"]["overdue"], 0)

    def test_weekly_and_monthly_assessments_aggregate_real_data(self):
        task = StudyTask.objects.filter(
            daily_plan__date=date(2026, 12, 15), subject__slug="dsa"
        ).first()
        self.client.post(
            reverse("task-toggle-completion", kwargs={"task_id": task.id}),
            {"is_completed": True, "completed_date": "2026-12-15", "confidence_level": "struggled"},
            format="json",
        )

        week1 = WeeklyAssessment.objects.get(user__username="analyst", week_number=1)
        patch_week = self.client.patch(
            reverse("weekly-assessment-detail", kwargs={"assessment_id": week1.id}),
            {
                "dsa_score": 80,
                "python_score": 90,
                "django_score": 85,
                "sql_score": 85,
                "is_completed": True,
                "next_week_focus": "Revise Array rotation",
            },
            format="json",
        )
        self.assertEqual(patch_week.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_week.data["overall_score"], 85.0)
        self.assertEqual(patch_week.data["live_stats"]["completed_count"], 1)

        dec_month = MonthlyAssessment.objects.get(user__username="analyst", month_key="2026-12")
        month_resp = self.client.get(
            reverse("monthly-assessment-detail", kwargs={"assessment_id": dec_month.id})
        )
        self.assertEqual(month_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(month_resp.data["live_stats"]["completed_tasks"], 1)
        self.assertEqual(len(month_resp.data["live_stats"]["weak_topics"]), 1)
