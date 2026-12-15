from datetime import date
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from tracker.models import Mistake, PersonalNote, ProjectTask, StudyTask, Subject, Topic


class ApiEndpointsTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data")

    def setUp(self):
        reg = self.client.post(
            reverse("auth-register"),
            {
                "username": "devuser",
                "email": "devuser@example.com",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
            },
            format="json",
        )
        self.token = reg.data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_unauthenticated_blocked(self):
        self.client.credentials()
        resp = self.client.get(reverse("dashboard"))
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_calendar_day_and_task_edit(self):
        day_url = reverse("calendar-day-detail", kwargs={"date_str": "2026-12-15"})
        resp = self.client.get(day_url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["day_number"], 1)
        self.assertEqual(len(resp.data["tasks"]), 4)
        self.assertEqual(resp.data["total_minutes"], 180)

        first_task_id = resp.data["tasks"][0]["id"]
        patch_resp = self.client.patch(
            reverse("task-detail-update", kwargs={"task_id": first_task_id}),
            {"title": "Updated DSA Task Title", "duration_minutes": 65},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(StudyTask.objects.get(id=first_task_id).title, "Updated DSA Task Title")

    def test_syllabus_search_and_dsa_orm_details(self):
        resp = self.client.get(reverse("syllabus-topics"), {"subject": "dsa", "search": "Two Sum"})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(resp.data["topics"]), 1)

        two_sum = Topic.objects.get(slug="dsa-p1-two-sum")
        detail = self.client.get(reverse("syllabus-topic-detail", kwargs={"topic_id": two_sum.id}))
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        for key in (
            "problem_statement",
            "examples",
            "pattern_name",
            "how_to_identify",
            "brute_force",
            "optimal_approach",
            "python_code",
            "line_by_line",
            "dry_run",
            "complexity",
            "similar_question",
        ):
            self.assertIn(key, detail.data["dsa_details"])

        orm_topic = Topic.objects.get(slug="orm-select-related")
        orm_detail = self.client.get(reverse("syllabus-topic-detail", kwargs={"topic_id": orm_topic.id}))
        for key in ("what_it_does", "why_used", "when_to_use", "practical_example", "sql_equivalent"):
            self.assertIn(key, orm_detail.data["orm_details"])

    def test_mistake_resolution_requires_independent_solve(self):
        dsa = Subject.objects.get(slug="dsa")
        topic = Topic.objects.get(slug="dsa-p1-two-sum")

        create_resp = self.client.post(
            reverse("mistakes-list-create"),
            {
                "subject": dsa.id,
                "topic": topic.id,
                "question_or_topic": "Two Sum HashMap",
                "incorrect_approach": "Checked element against itself",
                "correct_approach": "Check complement in dict before inserting current num",
                "why_mistake_happened": "Inserted before lookup",
                "missed_pattern": "Complement HashMap",
                "date": "2026-12-15",
            },
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        mistake_id = create_resp.data["id"]

        # Should reject marking resolved without solved_independently=True
        bad_patch = self.client.patch(
            reverse("mistakes-detail", kwargs={"pk": mistake_id}),
            {"reattempt_status": "resolved", "solved_independently": False},
            format="json",
        )
        self.assertEqual(bad_patch.status_code, status.HTTP_400_BAD_REQUEST)

        # Should accept when solved_independently=True
        good_patch = self.client.patch(
            reverse("mistakes-detail", kwargs={"pk": mistake_id}),
            {"reattempt_status": "resolved", "solved_independently": True},
            format="json",
        )
        self.assertEqual(good_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(Mistake.objects.get(id=mistake_id).reattempt_status, "resolved")

    def test_notes_project_export_and_reset(self):
        task = StudyTask.objects.filter(daily_plan__date=date(2026, 12, 15)).first()
        note_resp = self.client.post(
            reverse("notes-list-create"),
            {"study_task": task.id, "title": "Key insight", "content": "Always check edge cases."},
            format="json",
        )
        self.assertEqual(note_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(PersonalNote.objects.count(), 1)

        proj_list = self.client.get(reverse("project-tasks-list"))
        self.assertEqual(proj_list.status_code, status.HTTP_200_OK)
        p_id = proj_list.data["tasks"][0]["id"]
        p_patch = self.client.patch(
            reverse("project-task-detail", kwargs={"project_task_id": p_id}),
            {"is_completed": True, "notes": "Repo initialized"},
            format="json",
        )
        self.assertEqual(p_patch.status_code, status.HTTP_200_OK)
        self.assertTrue(ProjectTask.objects.get(id=p_id).is_completed)

        export_json = self.client.get(reverse("settings-export"), {"format": "json"})
        self.assertEqual(export_json.status_code, status.HTTP_200_OK)
        export_csv = self.client.get(reverse("settings-export"), {"format": "csv"})
        self.assertEqual(export_csv.status_code, status.HTTP_200_OK)

        bad_reset = self.client.post(
            reverse("settings-reset-progress"), {"confirmation": "NO"}, format="json"
        )
        self.assertEqual(bad_reset.status_code, status.HTTP_400_BAD_REQUEST)

        ok_reset = self.client.post(
            reverse("settings-reset-progress"), {"confirmation": "RESET"}, format="json"
        )
        self.assertEqual(ok_reset.status_code, status.HTTP_200_OK)
        self.assertEqual(PersonalNote.objects.count(), 0)
        self.assertFalse(ProjectTask.objects.get(order=1).is_completed)

    def test_change_password_and_delete_account(self):
        bad_pw = self.client.post(
            reverse("auth-change-password"),
            {
                "current_password": "WrongPassword!",
                "new_password": "NewStrongPassword123!",
                "confirm_password": "NewStrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(bad_pw.status_code, status.HTTP_400_BAD_REQUEST)

        ok_pw = self.client.post(
            reverse("auth-change-password"),
            {
                "current_password": "StrongPassword123!",
                "new_password": "NewStrongPassword123!",
                "confirm_password": "NewStrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(ok_pw.status_code, status.HTTP_200_OK)

        login_new = self.client.post(
            reverse("auth-login"),
            {"username": "devuser", "password": "NewStrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_new.status_code, status.HTTP_200_OK)

        bad_del = self.client.post(
            reverse("auth-delete-account"), {"confirmation": "NO"}, format="json"
        )
        self.assertEqual(bad_del.status_code, status.HTTP_400_BAD_REQUEST)

        ok_del = self.client.post(
            reverse("auth-delete-account"), {"confirmation": "DELETE"}, format="json"
        )
        self.assertEqual(ok_del.status_code, status.HTTP_200_OK)

        login_after = self.client.post(
            reverse("auth-login"),
            {"username": "devuser", "password": "NewStrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_after.status_code, status.HTTP_401_UNAUTHORIZED)
