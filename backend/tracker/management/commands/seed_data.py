"""
Idempotent management command to seed Subjects, Topics, all 107 DailyStudyPlans
(Dec 15, 2026 - Mar 31, 2027), StudyTasks, and user workspace checklists.
"""
from django.core.management.base import BaseCommand
from django.db import transaction

from tracker.models import DailyStudyPlan, StudyTask, Subject, Topic, User
from tracker.services.curriculum_data import build_complete_curriculum
from tracker.services.user_setup_service import provision_user_workspace


class Command(BaseCommand):
    help = "Seed the complete Dec 15, 2026 - Mar 31, 2027 study curriculum into PostgreSQL."

    def add_arguments(self, parser):
        parser.add_argument(
            "--with-demo-user",
            action="store_true",
            help="Create a clean demo user (demo / DemoUser123!) if not present.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        subjects_meta, all_topics, daily_plans = build_complete_curriculum()

        # 1. Seed Subjects
        subjects_by_slug = {}
        for s_data in subjects_meta:
            subj, _ = Subject.objects.update_or_create(
                slug=s_data["slug"],
                defaults={
                    "name": s_data["name"],
                    "daily_minutes": s_data["daily_minutes"],
                    "color": s_data["color"],
                    "order": s_data["order"],
                    "description": s_data["description"],
                },
            )
            subjects_by_slug[subj.slug] = subj

        # 2. Seed Topics
        topics_by_slug = {}
        for subj_slug, topic_list in all_topics.items():
            subj = subjects_by_slug[subj_slug]
            for order_idx, t_data in enumerate(topic_list, start=1):
                topic, _ = Topic.objects.update_or_create(
                    slug=t_data["slug"],
                    defaults={
                        "subject": subj,
                        "category": t_data["category"],
                        "title": t_data["title"],
                        "order": order_idx,
                        "difficulty": t_data.get("difficulty", "medium"),
                        "what_to_learn": t_data["what_to_learn"],
                        "why_important": t_data["why_important"],
                        "real_world_usage": t_data["real_world_usage"],
                        "subtopics": t_data.get("subtopics", []),
                        "practical_task": t_data["practical_task"],
                        "interview_questions": t_data.get("interview_questions", []),
                        "dsa_details": t_data.get("dsa_details", {}),
                        "orm_details": t_data.get("orm_details", {}),
                        "sql_details": t_data.get("sql_details", {}),
                        "python_details": t_data.get("python_details", {}),
                    },
                )
                topics_by_slug[topic.slug] = topic

        # 3. Seed DailyStudyPlans & StudyTasks
        for day_data in daily_plans:
            plan, _ = DailyStudyPlan.objects.update_or_create(
                date=day_data["date"],
                defaults={
                    "day_number": day_data["day_number"],
                    "title": day_data["title"],
                    "week_number": day_data["week_number"],
                    "month_key": day_data["month_key"],
                    "month_label": day_data["month_label"],
                    "is_sunday": day_data["is_sunday"],
                    "is_month_end": day_data["is_month_end"],
                },
            )
            for subj_slug, order_idx, duration, t_data in day_data["tasks"]:
                subj = subjects_by_slug[subj_slug]
                topic = topics_by_slug[t_data["slug"]]
                StudyTask.objects.update_or_create(
                    daily_plan=plan,
                    subject=subj,
                    defaults={
                        "topic": topic,
                        "title": t_data["title"],
                        "order": order_idx,
                        "duration_minutes": duration,
                        "subtopics": t_data.get("subtopics", []),
                        "what_to_learn": t_data["what_to_learn"],
                        "why_important": t_data["why_important"],
                        "real_world_usage": t_data["real_world_usage"],
                        "practical_task": t_data["practical_task"],
                        "interview_questions": t_data.get("interview_questions", []),
                    },
                )

        # Clean up obsolete topics no longer referenced by any StudyTask
        Topic.objects.exclude(slug__in=list(topics_by_slug.keys())).filter(
            study_tasks__isnull=True
        ).delete()

        # 4. Provision workspaces for existing users (and optional demo user)
        if options.get("with_demo_user"):
            demo_user, created = User.objects.get_or_create(
                username="demo",
                defaults={
                    "email": "demo@prep.local",
                    "first_name": "Backend",
                    "last_name": "Candidate",
                },
            )
            if created:
                demo_user.set_password("DemoUser123!")
                demo_user.save()

        for user in User.objects.all():
            provision_user_workspace(user)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {Subject.objects.count()} subjects, {Topic.objects.count()} topics, "
                f"{DailyStudyPlan.objects.count()} daily plans, and {StudyTask.objects.count()} study tasks."
            )
        )
