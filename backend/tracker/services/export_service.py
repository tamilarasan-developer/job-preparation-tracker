"""
CSV and JSON progress export builders.
"""
import csv
import io
from django.utils import timezone

from tracker.models import (
    Mistake,
    MonthlyAssessment,
    PersonalNote,
    ProjectTask,
    RevisionTask,
    TaskCompletion,
    WeeklyAssessment,
)
from tracker.services.analytics_service import get_dashboard_metrics


def build_json_export(user):
    """Return a structured JSON-serializable snapshot of all user progress."""
    dashboard = get_dashboard_metrics(user)

    completions = [
        {
            "date": str(c.study_task.daily_plan.date),
            "day_number": c.study_task.daily_plan.day_number,
            "subject": c.study_task.subject.name,
            "task_title": c.study_task.title,
            "topic": c.study_task.topic.title,
            "is_completed": c.is_completed,
            "completed_date": str(c.completed_date) if c.completed_date else None,
            "actual_minutes": c.actual_minutes,
            "confidence_level": c.confidence_level,
        }
        for c in TaskCompletion.objects.filter(user=user)
        .select_related("study_task__daily_plan", "study_task__subject", "study_task__topic")
        .order_by("study_task__daily_plan__date", "study_task__order")
    ]

    revisions = [
        {
            "topic": r.topic.title,
            "subject": r.topic.subject.name,
            "revision_number": r.revision_number,
            "interval_label": r.interval_label,
            "original_completion_date": str(r.original_completion_date),
            "scheduled_date": str(r.scheduled_date),
            "is_completed": r.is_completed,
            "priority_boost": r.priority_boost,
            "notes": r.notes,
        }
        for r in RevisionTask.objects.filter(user=user)
        .select_related("topic__subject")
        .order_by("scheduled_date", "revision_number")
    ]

    mistakes = [
        {
            "date": str(m.date),
            "subject": m.subject.name,
            "topic": m.topic.title if m.topic else None,
            "question_or_topic": m.question_or_topic,
            "incorrect_approach": m.incorrect_approach,
            "correct_approach": m.correct_approach,
            "why_mistake_happened": m.why_mistake_happened,
            "missed_pattern": m.missed_pattern,
            "reattempt_status": m.reattempt_status,
            "solved_independently": m.solved_independently,
        }
        for m in Mistake.objects.filter(user=user).select_related("subject", "topic")
    ]

    notes = [
        {
            "title": n.title,
            "subject": n.subject.name if n.subject else None,
            "topic": n.topic.title if n.topic else None,
            "content": n.content,
            "updated_at": n.updated_at.isoformat(),
        }
        for n in PersonalNote.objects.filter(user=user).select_related("subject", "topic")
    ]

    weekly_assessments = [
        {
            "week_number": w.week_number,
            "sunday_date": str(w.sunday_date),
            "dsa_score": w.dsa_score,
            "python_score": w.python_score,
            "django_score": w.django_score,
            "sql_score": w.sql_score,
            "overall_score": w.overall_score,
            "is_completed": w.is_completed,
            "next_week_focus": w.next_week_focus,
        }
        for w in WeeklyAssessment.objects.filter(user=user)
    ]

    monthly_assessments = [
        {
            "month_key": m.month_key,
            "month_label": m.month_label,
            "self_rating": m.self_rating,
            "is_completed": m.is_completed,
            "reflection_notes": m.reflection_notes,
            "action_plan": m.action_plan,
        }
        for m in MonthlyAssessment.objects.filter(user=user)
    ]

    project_tasks = [
        {
            "order": p.order,
            "phase": p.phase,
            "title": p.title,
            "is_completed": p.is_completed,
            "notes": p.notes,
        }
        for p in ProjectTask.objects.filter(user=user)
    ]

    return {
        "exported_at": timezone.now().isoformat(),
        "user": {
            "username": user.username,
            "email": user.email,
            "target_role": user.target_role,
            "prep_start_date": str(user.prep_start_date),
            "prep_end_date": str(user.prep_end_date),
        },
        "summary": {
            "overall_progress_pct": dashboard["overall_progress_pct"],
            "completed_tasks": dashboard["completed_tasks"],
            "total_tasks": dashboard["total_tasks"],
            "current_streak": dashboard["current_streak"],
            "subject_progress": dashboard["subject_progress"],
        },
        "completions": completions,
        "revisions": revisions,
        "mistakes": mistakes,
        "notes": notes,
        "weekly_assessments": weekly_assessments,
        "monthly_assessments": monthly_assessments,
        "project_tasks": project_tasks,
    }


def build_csv_export(user):
    """Return CSV text summarizing task completions, revisions, and mistakes."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Record Type",
            "Date",
            "Subject",
            "Title / Topic",
            "Status",
            "Confidence / Priority",
            "Details / Notes",
        ]
    )

    completions = (
        TaskCompletion.objects.filter(user=user)
        .select_related("study_task__daily_plan", "study_task__subject", "study_task__topic")
        .order_by("study_task__daily_plan__date", "study_task__order")
    )
    for c in completions:
        writer.writerow(
            [
                "Study Task",
                str(c.study_task.daily_plan.date),
                c.study_task.subject.name,
                c.study_task.title,
                "Completed" if c.is_completed else "Pending",
                c.confidence_level,
                f"Day {c.study_task.daily_plan.day_number} ({c.actual_minutes}m)",
            ]
        )

    revisions = (
        RevisionTask.objects.filter(user=user)
        .select_related("topic__subject")
        .order_by("scheduled_date", "revision_number")
    )
    for r in revisions:
        writer.writerow(
            [
                f"Revision #{r.revision_number}",
                str(r.scheduled_date),
                r.topic.subject.name,
                r.topic.title,
                "Completed" if r.is_completed else "Pending",
                "High Priority (Struggled)" if r.priority_boost else "Standard",
                f"{r.interval_label} | {r.notes}".strip(" |"),
            ]
        )

    mistakes = Mistake.objects.filter(user=user).select_related("subject")
    for m in mistakes:
        writer.writerow(
            [
                "Mistake",
                str(m.date),
                m.subject.name,
                m.question_or_topic,
                m.reattempt_status,
                "Independent Solve" if m.solved_independently else "Needs Re-solve",
                m.why_mistake_happened,
            ]
        )

    return output.getvalue()
