"""
Daily study calendar, task completion toggling, task editing, and confidence tracking.
"""
from datetime import date
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import (
    DailyStudyPlan,
    PersonalNote,
    ProjectTask,
    StudyTask,
    TaskCompletion,
    Topic,
)
from tracker.serializers import PersonalNoteSerializer, StudyTaskUpdateSerializer
from tracker.services.revision_service import (
    remove_uncompleted_revisions_for_task,
    schedule_revisions_for_completion,
    sync_topic_priority,
)


class CalendarMonthView(APIView):
    """Return calendar days (filtered by ?month=YYYY-MM or all) with per-task completion indicators."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        month_param = request.query_params.get("month")
        subject_slug = request.query_params.get("subject")
        status_filter = request.query_params.get("status")
        today_param = request.query_params.get("today")
        today_date = timezone.localdate()
        if today_param:
            try:
                today_date = date.fromisoformat(today_param)
            except ValueError:
                return Response(
                    {"detail": "Invalid today date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        plans_qs = DailyStudyPlan.objects.prefetch_related("tasks__subject", "tasks__topic").order_by("date")
        if month_param and month_param != "all":
            plans_qs = plans_qs.filter(month_key=month_param)

        completions_map = {
            c.study_task_id: c
            for c in TaskCompletion.objects.filter(user=request.user)
        }

        days_payload = []
        for plan in plans_qs:
            tasks_data = []
            completed_count = 0
            total_minutes = 0
            completed_minutes = 0
            is_past = plan.date < today_date
            is_today = plan.date == today_date

            for task in sorted(plan.tasks.all(), key=lambda t: t.order):
                comp = completions_map.get(task.id)
                is_done = bool(comp and comp.is_completed)
                if is_done:
                    completed_count += 1
                    completed_minutes += comp.actual_minutes if comp.actual_minutes > 0 else task.duration_minutes
                total_minutes += task.duration_minutes

                if subject_slug and task.subject.slug != subject_slug:
                    continue
                if status_filter == "completed" and not is_done:
                    continue
                if status_filter == "pending" and is_done:
                    continue
                if status_filter == "missed" and (is_done or not is_past):
                    continue

                tasks_data.append(
                    {
                        "id": task.id,
                        "title": task.title,
                        "order": task.order,
                        "duration_minutes": task.duration_minutes,
                        "subject_id": task.subject_id,
                        "subject_name": task.subject.name,
                        "subject_slug": task.subject.slug,
                        "subject_color": task.subject.color,
                        "topic_id": task.topic_id,
                        "topic_category": task.topic.category,
                        "is_completed": is_done,
                        "is_missed": is_past and not is_done,
                        "confidence_level": comp.confidence_level if comp else "understood",
                    }
                )

            all_tasks_count = plan.tasks.count()
            missed_count = max(all_tasks_count - completed_count, 0) if is_past else 0
            if all_tasks_count > 0 and completed_count == all_tasks_count:
                day_status = "completed"
            elif is_past and missed_count > 0:
                day_status = "missed"
            elif completed_count > 0:
                day_status = "in_progress"
            else:
                day_status = "upcoming"

            days_payload.append(
                {
                    "id": plan.id,
                    "date": str(plan.date),
                    "day_number": plan.day_number,
                    "title": plan.title,
                    "week_number": plan.week_number,
                    "month_key": plan.month_key,
                    "month_label": plan.month_label,
                    "is_sunday": plan.is_sunday,
                    "is_month_end": plan.is_month_end,
                    "is_past": is_past,
                    "is_today": is_today,
                    "day_status": day_status,
                    "missed_count": missed_count,
                    "completed_count": completed_count,
                    "total_count": all_tasks_count,
                    "completed_minutes": completed_minutes,
                    "total_minutes": total_minutes,
                    "tasks": tasks_data,
                }
            )

        return Response({"days": days_payload}, status=status.HTTP_200_OK)


class CalendarDayDetailView(APIView):
    """Return full study plan details for a specific YYYY-MM-DD date."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, date_str):
        try:
            target_date = date.fromisoformat(date_str)
        except ValueError:
            return Response(
                {"detail": "Invalid date format. Expected YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan = get_object_or_404(DailyStudyPlan, date=target_date)
        tasks_qs = (
            StudyTask.objects.filter(daily_plan=plan)
            .select_related("subject", "topic")
            .order_by("order")
        )

        completions_map = {
            c.study_task_id: c
            for c in TaskCompletion.objects.filter(user=request.user, study_task__in=tasks_qs)
        }
        notes_qs = PersonalNote.objects.filter(
            user=request.user, study_task__in=tasks_qs
        ).select_related("subject", "topic")
        notes_by_task = {}
        for note in notes_qs:
            notes_by_task.setdefault(note.study_task_id, []).append(PersonalNoteSerializer(note).data)

        linked_project_tasks = ProjectTask.objects.filter(
            user=request.user, linked_study_date=target_date
        ).values("id", "order", "phase", "title", "is_completed")

        today_date = timezone.localdate()
        is_past = target_date < today_date
        tasks_payload = []
        completed_minutes = 0
        total_minutes = 0
        completed_count = 0

        for task in tasks_qs:
            comp = completions_map.get(task.id)
            is_done = bool(comp and comp.is_completed)
            total_minutes += task.duration_minutes
            if is_done:
                completed_count += 1
                completed_minutes += comp.actual_minutes if comp.actual_minutes > 0 else task.duration_minutes

            tasks_payload.append(
                {
                    "id": task.id,
                    "order": task.order,
                    "title": task.title,
                    "duration_minutes": task.duration_minutes,
                    "subject": {
                        "id": task.subject.id,
                        "name": task.subject.name,
                        "slug": task.subject.slug,
                        "color": task.subject.color,
                    },
                    "topic": {
                        "id": task.topic.id,
                        "slug": task.topic.slug,
                        "title": task.topic.title,
                        "category": task.topic.category,
                        "difficulty": task.topic.difficulty,
                        "dsa_details": task.topic.dsa_details,
                        "orm_details": task.topic.orm_details,
                        "sql_details": task.topic.sql_details,
                        "python_details": task.topic.python_details,
                    },
                    "subtopics": task.subtopics,
                    "what_to_learn": task.what_to_learn,
                    "why_important": task.why_important,
                    "real_world_usage": task.real_world_usage,
                    "practical_task": task.practical_task,
                    "interview_questions": task.interview_questions,
                    "is_completed": is_done,
                    "is_missed": is_past and not is_done,
                    "completed_at": comp.completed_at.isoformat() if comp and comp.completed_at else None,
                    "completed_date": str(comp.completed_date) if comp and comp.completed_date else None,
                    "actual_minutes": comp.actual_minutes if comp else 0,
                    "confidence_level": comp.confidence_level if comp else "understood",
                    "notes": notes_by_task.get(task.id, []),
                }
            )

        incomplete_count = max(len(tasks_payload) - completed_count, 0)
        return Response(
            {
                "id": plan.id,
                "date": str(plan.date),
                "day_number": plan.day_number,
                "title": plan.title,
                "week_number": plan.week_number,
                "month_key": plan.month_key,
                "month_label": plan.month_label,
                "is_sunday": plan.is_sunday,
                "is_month_end": plan.is_month_end,
                "is_past": is_past,
                "is_today": target_date == today_date,
                "incomplete_count": incomplete_count,
                "is_missed_day": is_past and incomplete_count > 0,
                "completed_minutes": completed_minutes,
                "total_minutes": total_minutes,
                "tasks": tasks_payload,
                "linked_project_tasks": list(linked_project_tasks),
            },
            status=status.HTTP_200_OK,
        )


class TaskToggleCompletionView(APIView):
    """Toggle completion for a StudyTask and trigger/clean automatic 5-step revisions."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, task_id):
        task = get_object_or_404(
            StudyTask.objects.select_related("daily_plan", "topic", "subject"),
            id=task_id,
        )
        existing = TaskCompletion.objects.filter(user=request.user, study_task=task).first()

        if "is_completed" in request.data:
            new_completed = bool(request.data["is_completed"])
        else:
            new_completed = not (existing.is_completed if existing else False)

        confidence = request.data.get(
            "confidence_level",
            existing.confidence_level if existing else "understood",
        )
        if confidence not in ("understood", "needs_practice", "struggled"):
            return Response(
                {"detail": "confidence_level must be 'understood', 'needs_practice', or 'struggled'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Allow specifying completed_date or default to today's local date
        comp_date_str = request.data.get("completed_date")
        if comp_date_str:
            try:
                comp_date = date.fromisoformat(comp_date_str)
            except ValueError:
                return Response(
                    {"detail": "Invalid completed_date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            comp_date = timezone.localdate()

        actual_minutes = request.data.get(
            "actual_minutes",
            task.duration_minutes if new_completed else 0,
        )
        try:
            actual_minutes = max(0, int(actual_minutes))
        except (TypeError, ValueError):
            return Response(
                {"detail": "actual_minutes must be an integer."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        completion, _ = TaskCompletion.objects.update_or_create(
            user=request.user,
            study_task=task,
            defaults={
                "is_completed": new_completed,
                "completed_at": timezone.now() if new_completed else None,
                "completed_date": comp_date if new_completed else None,
                "actual_minutes": actual_minutes if new_completed else 0,
                "confidence_level": confidence,
            },
        )

        revisions_count = 0
        if new_completed:
            revs = schedule_revisions_for_completion(
                user=request.user,
                study_task=task,
                completion_date=comp_date,
                confidence_level=confidence,
            )
            revisions_count = len(revs)
        else:
            remove_uncompleted_revisions_for_task(request.user, task)

        return Response(
            {
                "task_id": task.id,
                "is_completed": completion.is_completed,
                "completed_date": str(completion.completed_date) if completion.completed_date else None,
                "actual_minutes": completion.actual_minutes,
                "confidence_level": completion.confidence_level,
                "revisions_scheduled": revisions_count,
            },
            status=status.HTTP_200_OK,
        )


class TaskDetailUpdateView(APIView):
    """Edit StudyTask details cleanly."""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, task_id):
        task = get_object_or_404(StudyTask, id=task_id)
        serializer = StudyTaskUpdateSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class TopicConfidenceUpdateView(APIView):
    """Update confidence level on a topic and synchronize revision priority boost."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def patch(self, request, topic_id):
        topic = get_object_or_404(Topic, id=topic_id)
        confidence = request.data.get("confidence_level")
        if confidence not in ("understood", "needs_practice", "struggled"):
            return Response(
                {"detail": "confidence_level must be 'understood', 'needs_practice', or 'struggled'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        completions = TaskCompletion.objects.filter(user=request.user, study_task__topic=topic)
        if completions.exists():
            completions.update(confidence_level=confidence)
        else:
            first_task = StudyTask.objects.filter(topic=topic).first()
            if first_task:
                TaskCompletion.objects.create(
                    user=request.user,
                    study_task=first_task,
                    is_completed=False,
                    confidence_level=confidence,
                )

        sync_topic_priority(request.user, topic)
        return Response(
            {"topic_id": topic.id, "confidence_level": confidence},
            status=status.HTTP_200_OK,
        )
