"""
Automatic spaced revision scheduling and struggle-priority logic.
"""
from datetime import timedelta
from django.db import transaction

from tracker.models import Mistake, RevisionTask, TaskCompletion

REVISION_SCHEDULE = [
    (1, 1, "First revision (Next day - 1 day after completion)"),
    (2, 3, "Second revision (After 3 days)"),
    (3, 7, "Third revision (After 7 days)"),
    (4, 14, "Fourth revision (After 14 days)"),
    (5, 30, "Fifth revision (After 30 days)"),
]


def _topic_has_struggle(user, topic, confidence_level=None):
    """Return True if the user struggled with this topic or has unresolved mistakes."""
    if confidence_level == "struggled":
        return True
    has_struggled_completion = TaskCompletion.objects.filter(
        user=user,
        study_task__topic=topic,
        confidence_level="struggled",
    ).exists()
    if has_struggled_completion:
        return True
    return Mistake.objects.filter(
        user=user,
        topic=topic,
        reattempt_status__in=["unresolved", "reattempted"],
    ).exists()


@transaction.atomic
def schedule_revisions_for_completion(user, study_task, completion_date, confidence_level="understood"):
    """
    Create the 5 spaced revision tasks (1, 3, 7, 14, 30 days after completion)
    for a completed topic, avoiding duplicates via unique constraint + get_or_create.
    """
    topic = study_task.topic
    boost = _topic_has_struggle(user, topic, confidence_level=confidence_level)
    created_revisions = []

    for rev_number, interval_days, interval_label in REVISION_SCHEDULE:
        scheduled_date = completion_date + timedelta(days=interval_days)
        revision, created = RevisionTask.objects.get_or_create(
            user=user,
            topic=topic,
            revision_number=rev_number,
            defaults={
                "study_task": study_task,
                "interval_days": interval_days,
                "interval_label": interval_label,
                "original_completion_date": completion_date,
                "scheduled_date": scheduled_date,
                "priority_boost": boost,
            },
        )
        if not created and boost and not revision.priority_boost and not revision.is_completed:
            revision.priority_boost = True
            revision.save(update_fields=["priority_boost", "updated_at"])
        created_revisions.append(revision)

    return created_revisions


@transaction.atomic
def remove_uncompleted_revisions_for_task(user, study_task):
    """
    Remove uncompleted revisions for a topic when the user unchecks the only
    completed task for that topic. Already-completed revisions are preserved.
    """
    other_completed_exists = TaskCompletion.objects.filter(
        user=user,
        study_task__topic=study_task.topic,
        is_completed=True,
    ).exclude(study_task=study_task).exists()

    if not other_completed_exists:
        RevisionTask.objects.filter(
            user=user,
            topic=study_task.topic,
            is_completed=False,
        ).delete()


@transaction.atomic
def sync_topic_priority(user, topic):
    """Synchronize priority_boost on uncompleted revisions for a topic."""
    if topic is None:
        return
    boost = _topic_has_struggle(user, topic)
    RevisionTask.objects.filter(
        user=user,
        topic=topic,
        is_completed=False,
    ).update(priority_boost=boost)
