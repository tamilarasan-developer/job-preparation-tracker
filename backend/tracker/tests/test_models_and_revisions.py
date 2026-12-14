from datetime import date, timedelta
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from tracker.models import (
    DailyStudyPlan,
    MonthlyAssessment,
    ProjectTask,
    RevisionTask,
    StudyTask,
    TaskCompletion,
    User,
    WeeklyAssessment,
)


class RevisionSchedulingTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data")

    def setUp(self):
        resp = self.client.post(
            reverse("auth-register"),
            {
                "username": "candidate1",
                "email": "candidate1@example.com",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.user = User.objects.get(username="candidate1")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {resp.data['access']}")

    def test_workspace_provisioned_on_register(self):
        self.assertEqual(DailyStudyPlan.objects.count(), 107)
        self.assertEqual(StudyTask.objects.count(), 428)
        self.assertEqual(WeeklyAssessment.objects.filter(user=self.user).count(), 15)
        self.assertEqual(MonthlyAssessment.objects.filter(user=self.user).count(), 4)
        self.assertEqual(ProjectTask.objects.filter(user=self.user).count(), 12)

    def test_completing_task_schedules_five_revisions_without_duplicates(self):
        day1_task = StudyTask.objects.filter(
            daily_plan__date=date(2026, 12, 15),
            subject__slug="python",
        ).first()
        comp_date = date(2026, 12, 15)

        url = reverse("task-toggle-completion", kwargs={"task_id": day1_task.id})
        resp = self.client.post(
            url,
            {
                "is_completed": True,
                "completed_date": str(comp_date),
                "confidence_level": "struggled",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["revisions_scheduled"], 5)

        revs = list(
            RevisionTask.objects.filter(user=self.user, topic=day1_task.topic).order_by(
                "revision_number"
            )
        )
        self.assertEqual(len(revs), 5)
        expected_offsets = [1, 3, 7, 14, 30]
        for rev, offset in zip(revs, expected_offsets):
            self.assertEqual(rev.scheduled_date, comp_date + timedelta(days=offset))
            self.assertFalse(rev.is_completed)
            self.assertTrue(rev.priority_boost)

        # Re-posting completion does not create duplicate revisions
        resp2 = self.client.post(
            url,
            {"is_completed": True, "completed_date": str(comp_date)},
            format="json",
        )
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(
            RevisionTask.objects.filter(user=self.user, topic=day1_task.topic).count(), 5
        )

    def test_manual_revision_completion_and_uncheck_cleanup(self):
        task = StudyTask.objects.filter(
            daily_plan__date=date(2026, 12, 15),
            subject__slug="dsa",
        ).first()
        toggle_url = reverse("task-toggle-completion", kwargs={"task_id": task.id})
        self.client.post(
            toggle_url,
            {"is_completed": True, "completed_date": "2026-12-15"},
            format="json",
        )

        rev1 = RevisionTask.objects.get(user=self.user, topic=task.topic, revision_number=1)
        rev_url = reverse("revision-complete", kwargs={"revision_id": rev1.id})
        rev_resp = self.client.post(
            rev_url,
            {"is_completed": True, "notes": "Solved without notes"},
            format="json",
        )
        self.assertEqual(rev_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(rev_resp.data["is_completed"])

        # Unchecking task removes uncompleted revisions (2..5) but preserves completed rev1
        self.client.post(toggle_url, {"is_completed": False}, format="json")
        remaining = RevisionTask.objects.filter(user=self.user, topic=task.topic)
        self.assertEqual(remaining.count(), 1)
        self.assertEqual(remaining.first().revision_number, 1)
        self.assertFalse(TaskCompletion.objects.get(user=self.user, study_task=task).is_completed)
