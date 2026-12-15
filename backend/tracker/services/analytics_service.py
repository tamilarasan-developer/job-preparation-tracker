"""
Database-backed analytics, streak calculation, dashboard metrics,
and weekly/monthly assessment aggregation.
"""
from datetime import date, timedelta
from django.db.models import Count, Q, Sum
from django.utils import timezone

from tracker.models import (
    DailyStudyPlan,
    Mistake,
    RevisionTask,
    StudyTask,
    Subject,
    TaskCompletion,
    WeeklyAssessment,
)

PREP_START_DATE = date(2026, 12, 15)
PREP_END_DATE = date(2027, 3, 31)
TOTAL_PREP_DAYS = (PREP_END_DATE - PREP_START_DATE).days + 1  # 107 days


def get_prep_day_context(ref_date):
    """Determine current preparation day number and status relative to Dec 15, 2026 - Mar 31, 2027."""
    if ref_date < PREP_START_DATE:
        days_until = (PREP_START_DATE - ref_date).days
        return {
            "prep_day_number": 0,
            "prep_status": "upcoming",
            "status_label": f"Starts in {days_until} day{'s' if days_until != 1 else ''} (Dec 15, 2026)",
            "active_plan_date": PREP_START_DATE,
        }
    if ref_date > PREP_END_DATE:
        return {
            "prep_day_number": TOTAL_PREP_DAYS,
            "prep_status": "finished",
            "status_label": "Preparation period completed (107 / 107 days)",
            "active_plan_date": PREP_END_DATE,
        }
    day_num = (ref_date - PREP_START_DATE).days + 1
    return {
        "prep_day_number": day_num,
        "prep_status": "active",
        "status_label": f"Day {day_num} of {TOTAL_PREP_DAYS}",
        "active_plan_date": ref_date,
    }


def calculate_study_streak(user, ref_date):
    """
    Calculate consecutive study days with at least one completed task,
    counting backward from ref_date (or yesterday if today has no completions yet).
    """
    completed_dates = set(
        TaskCompletion.objects.filter(
            user=user,
            is_completed=True,
            completed_date__isnull=False,
        ).values_list("completed_date", flat=True)
    )
    if not completed_dates:
        return 0

    cursor = ref_date
    if cursor not in completed_dates:
        yesterday = ref_date - timedelta(days=1)
        if yesterday not in completed_dates:
            return 0
        cursor = yesterday

    streak = 0
    while cursor in completed_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def get_dashboard_metrics(user, ref_date=None):
    """Compute all dashboard metrics directly from PostgreSQL records."""
    if ref_date is None:
        ref_date = timezone.localdate()

    prep_ctx = get_prep_day_context(ref_date)
    active_plan_date = prep_ctx["active_plan_date"]

    # Overall progress across all StudyTasks
    total_tasks = StudyTask.objects.count()
    completed_task_ids = set(
        TaskCompletion.objects.filter(user=user, is_completed=True).values_list(
            "study_task_id", flat=True
        )
    )
    completed_tasks = len(completed_task_ids)
    overall_progress_pct = round((completed_tasks / total_tasks) * 100, 1) if total_tasks else 0.0

    # Today's study time (tasks completed on ref_date OR scheduled for ref_date and completed)
    today_completions = TaskCompletion.objects.filter(
        user=user,
        is_completed=True,
    ).filter(
        Q(completed_date=ref_date) | Q(study_task__daily_plan__date=ref_date)
    ).select_related("study_task")

    seen_today_ids = set()
    today_completed_minutes = 0
    for comp in today_completions:
        if comp.study_task_id not in seen_today_ids:
            seen_today_ids.add(comp.study_task_id)
            mins = comp.actual_minutes if comp.actual_minutes > 0 else comp.study_task.duration_minutes
            today_completed_minutes += mins

    # Active day plan tasks (today's scheduled tasks, or Day 1 if before start)
    active_plan = DailyStudyPlan.objects.filter(date=active_plan_date).first()
    active_tasks_qs = (
        StudyTask.objects.filter(daily_plan=active_plan)
        .select_related("subject", "topic")
        .order_by("order")
        if active_plan
        else StudyTask.objects.none()
    )

    completions_map = {
        c.study_task_id: c
        for c in TaskCompletion.objects.filter(user=user, study_task__in=active_tasks_qs)
    }

    today_tasks = []
    active_completed_count = 0
    for task in active_tasks_qs:
        comp = completions_map.get(task.id)
        is_done = bool(comp and comp.is_completed)
        if is_done:
            active_completed_count += 1
        today_tasks.append(
            {
                "id": task.id,
                "title": task.title,
                "subject_id": task.subject_id,
                "subject_name": task.subject.name,
                "subject_slug": task.subject.slug,
                "subject_color": task.subject.color,
                "topic_id": task.topic_id,
                "topic_title": task.topic.title,
                "duration_minutes": task.duration_minutes,
                "is_completed": is_done,
                "confidence_level": comp.confidence_level if comp else "understood",
            }
        )

    pending_tasks_today = max(len(today_tasks) - active_completed_count, 0)

    # Pending tasks up to active_plan_date (overdue/uncompleted study tasks up to today)
    tasks_up_to_today = StudyTask.objects.filter(daily_plan__date__lte=active_plan_date).count()
    completed_up_to_today = TaskCompletion.objects.filter(
        user=user,
        is_completed=True,
        study_task__daily_plan__date__lte=active_plan_date,
    ).count()
    pending_tasks_to_date = max(tasks_up_to_today - completed_up_to_today, 0)

    # Missed / incomplete tasks on strictly past dates (< ref_date)
    past_tasks_qs = (
        StudyTask.objects.filter(daily_plan__date__lt=ref_date)
        .exclude(id__in=completed_task_ids)
        .select_related("daily_plan", "subject")
        .order_by("-daily_plan__date", "order")
    )
    yesterday = ref_date - timedelta(days=1)
    missed_yesterday_count = 0
    missed_days_map = {}
    for pt in past_tasks_qs:
        d_str = str(pt.daily_plan.date)
        if pt.daily_plan.date == yesterday:
            missed_yesterday_count += 1
        if d_str not in missed_days_map:
            missed_days_map[d_str] = {
                "date": d_str,
                "day_number": pt.daily_plan.day_number,
                "missed_count": 0,
                "tasks": [],
            }
        missed_days_map[d_str]["missed_count"] += 1
        missed_days_map[d_str]["tasks"].append(
            {
                "id": pt.id,
                "title": pt.title,
                "subject_name": pt.subject.name,
                "subject_color": pt.subject.color,
            }
        )
    missed_past_days = list(missed_days_map.values())
    missed_past_tasks_count = past_tasks_qs.count()

    # Subject-wise progress
    subjects = Subject.objects.all().order_by("order")
    subject_progress = []
    for subj in subjects:
        subj_total = StudyTask.objects.filter(subject=subj).count()
        subj_done_qs = TaskCompletion.objects.filter(
            user=user, is_completed=True, study_task__subject=subj
        ).select_related("study_task")
        subj_done = subj_done_qs.count()
        subj_minutes = sum(
            c.actual_minutes if c.actual_minutes > 0 else c.study_task.duration_minutes
            for c in subj_done_qs
        )
        pct = round((subj_done / subj_total) * 100, 1) if subj_total else 0.0
        subject_progress.append(
            {
                "id": subj.id,
                "name": subj.name,
                "slug": subj.slug,
                "color": subj.color,
                "daily_minutes": subj.daily_minutes,
                "completed_tasks": subj_done,
                "total_tasks": subj_total,
                "percentage": pct,
                "completed_minutes": subj_minutes,
            }
        )

    # Current study streak
    current_streak = calculate_study_streak(user, ref_date)

    # Revisions breakdown
    overdue_revisions_qs = RevisionTask.objects.filter(
        user=user, is_completed=False, scheduled_date__lt=ref_date
    ).select_related("topic__subject")
    due_today_revisions_qs = RevisionTask.objects.filter(
        user=user, is_completed=False, scheduled_date=ref_date
    ).select_related("topic__subject")
    upcoming_revisions_qs = RevisionTask.objects.filter(
        user=user, is_completed=False, scheduled_date__gt=ref_date
    ).select_related("topic__subject")

    preview_revisions_qs = RevisionTask.objects.filter(
        user=user, is_completed=False
    ).select_related("topic__subject").order_by("-priority_boost", "scheduled_date", "revision_number")[:6]

    upcoming_revisions_preview = [
        {
            "id": r.id,
            "topic_id": r.topic_id,
            "topic_title": r.topic.title,
            "subject_name": r.topic.subject.name,
            "subject_color": r.topic.subject.color,
            "revision_number": r.revision_number,
            "interval_label": r.interval_label,
            "original_completion_date": str(r.original_completion_date),
            "scheduled_date": str(r.scheduled_date),
            "is_overdue": r.scheduled_date < ref_date,
            "is_due_today": r.scheduled_date == ref_date,
            "priority_boost": r.priority_boost,
        }
        for r in preview_revisions_qs
    ]

    # Weekly completion percentage (Monday..Sunday containing active_plan_date)
    week_start = active_plan_date - timedelta(days=active_plan_date.weekday())
    week_end = week_start + timedelta(days=6)
    week_total = StudyTask.objects.filter(
        daily_plan__date__gte=week_start,
        daily_plan__date__lte=week_end,
    ).count()
    week_completed = TaskCompletion.objects.filter(
        user=user,
        is_completed=True,
        study_task__daily_plan__date__gte=week_start,
        study_task__daily_plan__date__lte=week_end,
    ).count()
    weekly_completion_pct = round((week_completed / week_total) * 100, 1) if week_total else 0.0

    # Monthly progress chart (4 months across Dec 2026 - Mar 2027)
    months_meta = [
        ("2026-12", "Dec 2026"),
        ("2027-01", "Jan 2027"),
        ("2027-02", "Feb 2027"),
        ("2027-03", "Mar 2027"),
    ]
    monthly_progress_chart = []
    for month_key, short_label in months_meta:
        m_total = StudyTask.objects.filter(daily_plan__month_key=month_key).count()
        m_done = TaskCompletion.objects.filter(
            user=user,
            is_completed=True,
            study_task__daily_plan__month_key=month_key,
        ).count()
        m_pct = round((m_done / m_total) * 100, 1) if m_total else 0.0
        monthly_progress_chart.append(
            {
                "month_key": month_key,
                "month": short_label,
                "completed": m_done,
                "total": m_total,
                "percentage": m_pct,
            }
        )

    # Struggled topics & unresolved mistakes counts
    struggled_topics_count = (
        TaskCompletion.objects.filter(user=user, confidence_level="struggled")
        .values("study_task__topic_id")
        .distinct()
        .count()
    )
    unresolved_mistakes_count = Mistake.objects.filter(
        user=user,
        reattempt_status__in=["unresolved", "reattempted"],
    ).count()

    return {
        "today_date": str(ref_date),
        "active_plan_date": str(active_plan_date),
        "prep_day_number": prep_ctx["prep_day_number"],
        "total_prep_days": TOTAL_PREP_DAYS,
        "prep_status": prep_ctx["prep_status"],
        "status_label": prep_ctx["status_label"],
        "daily_target_minutes": user.daily_study_minutes,
        "today_completed_minutes": today_completed_minutes,
        "today_tasks_completed": active_completed_count,
        "today_tasks_total": len(today_tasks),
        "today_tasks": today_tasks,
        "overall_progress_pct": overall_progress_pct,
        "completed_tasks": completed_tasks,
        "total_tasks": total_tasks,
        "subject_progress": subject_progress,
        "current_streak": current_streak,
        "pending_tasks_today": pending_tasks_today,
        "pending_tasks_to_date": pending_tasks_to_date,
        "missed_yesterday_count": missed_yesterday_count,
        "missed_past_tasks_count": missed_past_tasks_count,
        "missed_past_days": missed_past_days,
        "overdue_revisions_count": overdue_revisions_qs.count(),
        "due_today_revisions_count": due_today_revisions_qs.count(),
        "upcoming_revisions_count": upcoming_revisions_qs.count(),
        "upcoming_revisions_preview": upcoming_revisions_preview,
        "weekly_completion_pct": weekly_completion_pct,
        "weekly_completed_tasks": week_completed,
        "weekly_total_tasks": week_total,
        "current_week_range": f"{week_start} to {week_end}",
        "monthly_progress_chart": monthly_progress_chart,
        "struggled_topics_count": struggled_topics_count,
        "unresolved_mistakes_count": unresolved_mistakes_count,
    }


def _build_weekly_stats_from_cache(tasks_in_week, completions, mistakes_in_week, unresolved_summary):
    topics_completed = []
    topics_not_completed = []
    for task in tasks_in_week:
        comp = completions.get(task.id)
        item = {
            "task_id": task.id,
            "date": str(task.daily_plan.date),
            "subject": task.subject.name,
            "subject_color": task.subject.color,
            "topic_id": task.topic_id,
            "title": task.title,
            "confidence_level": comp.confidence_level if comp else None,
        }
        if comp and comp.is_completed:
            topics_completed.append(item)
        else:
            topics_not_completed.append(item)

    mistakes_summary = [
        {
            "id": m.id,
            "subject": m.subject.name,
            "question_or_topic": m.question_or_topic,
            "missed_pattern": m.missed_pattern,
            "reattempt_status": m.reattempt_status,
            "date": str(m.date),
        }
        for m in mistakes_in_week
    ]

    total = len(tasks_in_week)
    done = len(topics_completed)
    completion_pct = round((done / total) * 100, 1) if total else 0.0

    recommended_items = [t["title"] for t in topics_not_completed[:3]]
    struggled = [t["title"] for t in topics_completed if t["confidence_level"] == "struggled"]
    if struggled:
        recommended_items.extend([f"Revisit struggled topic: {s}" for s in struggled[:2]])

    return {
        "total_tasks": total,
        "completed_count": done,
        "completion_pct": completion_pct,
        "topics_completed": topics_completed,
        "topics_not_completed": topics_not_completed,
        "mistakes_this_week": mistakes_summary,
        "unresolved_mistakes": unresolved_summary,
        "recommended_focus": "; ".join(recommended_items) if recommended_items else "Continue next week's scheduled syllabus and complete due revisions.",
    }


def compute_all_weekly_live_stats(user, assessments):
    """Batch-compute live stats for all WeeklyAssessments in 4 total DB queries."""
    all_tasks = list(
        StudyTask.objects.select_related("daily_plan", "subject", "topic").order_by(
            "daily_plan__date", "order"
        )
    )
    completions = {
        c.study_task_id: c for c in TaskCompletion.objects.filter(user=user)
    }
    all_mistakes = list(Mistake.objects.filter(user=user).select_related("subject"))
    unresolved_summary = [
        {
            "id": m.id,
            "subject": m.subject.name,
            "question_or_topic": m.question_or_topic,
            "missed_pattern": m.missed_pattern,
            "reattempt_status": m.reattempt_status,
        }
        for m in all_mistakes
        if m.reattempt_status in ("unresolved", "reattempted")
    ][:10]

    stats_by_id = {}
    for assessment in assessments:
        w_tasks = [
            t
            for t in all_tasks
            if assessment.week_start_date <= t.daily_plan.date <= assessment.week_end_date
        ]
        w_mistakes = [
            m
            for m in all_mistakes
            if assessment.week_start_date <= m.date <= assessment.week_end_date
        ]
        stats_by_id[assessment.id] = _build_weekly_stats_from_cache(
            w_tasks, completions, w_mistakes, unresolved_summary
        )
    return stats_by_id


def compute_weekly_live_stats(user, assessment):
    """Aggregate real completed/incomplete tasks and mistakes for a WeeklyAssessment window."""
    tasks_in_week = list(
        StudyTask.objects.filter(
            daily_plan__date__gte=assessment.week_start_date,
            daily_plan__date__lte=assessment.week_end_date,
        )
        .select_related("daily_plan", "subject", "topic")
        .order_by("daily_plan__date", "order")
    )

    completions = {
        c.study_task_id: c
        for c in TaskCompletion.objects.filter(user=user, study_task__in=tasks_in_week)
    }

    mistakes_qs = list(
        Mistake.objects.filter(
            user=user,
            date__gte=assessment.week_start_date,
            date__lte=assessment.week_end_date,
        ).select_related("subject")
    )

    unresolved_mistakes = Mistake.objects.filter(
        user=user,
        reattempt_status__in=["unresolved", "reattempted"],
    ).select_related("subject")[:10]

    unresolved_summary = [
        {
            "id": m.id,
            "subject": m.subject.name,
            "question_or_topic": m.question_or_topic,
            "missed_pattern": m.missed_pattern,
            "reattempt_status": m.reattempt_status,
        }
        for m in unresolved_mistakes
    ]

    return _build_weekly_stats_from_cache(
        tasks_in_week, completions, mistakes_qs, unresolved_summary
    )


def compute_monthly_live_stats(user, assessment):
    """Aggregate real monthly metrics: overall, per-subject, weak/strong topics, pending revisions, weekly results."""
    tasks_in_month = StudyTask.objects.filter(
        daily_plan__date__gte=assessment.start_date,
        daily_plan__date__lte=assessment.end_date,
    ).select_related("subject", "topic", "daily_plan")

    completions = {
        c.study_task_id: c
        for c in TaskCompletion.objects.filter(user=user, study_task__in=tasks_in_month)
    }

    total_tasks = tasks_in_month.count()
    completed_tasks = sum(1 for c in completions.values() if c.is_completed)
    overall_completion = round((completed_tasks / total_tasks) * 100, 1) if total_tasks else 0.0

    # Subject-wise progress in this month
    subject_progress = []
    for subj in Subject.objects.all().order_by("order"):
        s_tasks = [t for t in tasks_in_month if t.subject_id == subj.id]
        s_done = sum(1 for t in s_tasks if completions.get(t.id) and completions[t.id].is_completed)
        s_total = len(s_tasks)
        subject_progress.append(
            {
                "subject_id": subj.id,
                "name": subj.name,
                "slug": subj.slug,
                "color": subj.color,
                "completed": s_done,
                "total": s_total,
                "percentage": round((s_done / s_total) * 100, 1) if s_total else 0.0,
            }
        )

    # Weak vs Strong topics
    unresolved_topic_ids = set(
        Mistake.objects.filter(
            user=user,
            topic__isnull=False,
            reattempt_status__in=["unresolved", "reattempted"],
        ).values_list("topic_id", flat=True)
    )
    completed_revision_topic_ids = set(
        RevisionTask.objects.filter(user=user, is_completed=True).values_list("topic_id", flat=True)
    )

    weak_topics = []
    strong_topics = []
    seen_weak = set()
    seen_strong = set()

    for task in tasks_in_month:
        comp = completions.get(task.id)
        t_id = task.topic_id
        if comp and comp.is_completed:
            if (comp.confidence_level == "struggled" or t_id in unresolved_topic_ids) and t_id not in seen_weak:
                seen_weak.add(t_id)
                weak_topics.append(
                    {
                        "topic_id": t_id,
                        "title": task.topic.title,
                        "subject": task.subject.name,
                        "reason": "Marked as struggled or has unresolved mistake",
                    }
                )
            elif comp.confidence_level == "understood" and t_id not in unresolved_topic_ids and t_id not in seen_strong:
                seen_strong.add(t_id)
                strong_topics.append(
                    {
                        "topic_id": t_id,
                        "title": task.topic.title,
                        "subject": task.subject.name,
                        "revised": t_id in completed_revision_topic_ids,
                    }
                )

    pending_revisions_qs = RevisionTask.objects.filter(
        user=user,
        is_completed=False,
        scheduled_date__lte=assessment.end_date,
    ).select_related("topic__subject")

    pending_revisions = [
        {
            "id": r.id,
            "topic": r.topic.title,
            "subject": r.topic.subject.name,
            "scheduled_date": str(r.scheduled_date),
            "revision_number": r.revision_number,
            "priority_boost": r.priority_boost,
        }
        for r in pending_revisions_qs[:20]
    ]

    weekly_results = [
        {
            "id": w.id,
            "week_number": w.week_number,
            "sunday_date": str(w.sunday_date),
            "dsa_score": w.dsa_score,
            "python_score": w.python_score,
            "django_score": w.django_score,
            "sql_score": w.sql_score,
            "overall_score": w.overall_score,
            "is_completed": w.is_completed,
        }
        for w in WeeklyAssessment.objects.filter(
            user=user,
            sunday_date__gte=assessment.start_date,
            sunday_date__lte=assessment.end_date,
        ).order_by("week_number")
    ]

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overall_completion": overall_completion,
        "subject_progress": subject_progress,
        "weak_topics": weak_topics[:15],
        "strong_topics": strong_topics[:15],
        "pending_revisions_count": pending_revisions_qs.count(),
        "pending_revisions": pending_revisions,
        "weekly_results": weekly_results,
    }
