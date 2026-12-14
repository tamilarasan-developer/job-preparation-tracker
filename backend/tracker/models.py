"""
Database models for the Job Preparation Tracker application.
"""
from datetime import date

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user storing interview preparation profile and preferences."""

    THEME_CHOICES = [
        ("light", "Light"),
        ("dark", "Dark"),
    ]

    email = models.EmailField(unique=True)
    target_role = models.CharField(
        max_length=150,
        default="Python Backend Developer / Django Developer",
    )
    experience_years = models.FloatField(default=2.0)
    target_companies = models.CharField(
        max_length=255,
        default="Service-based and product-based companies",
    )
    daily_study_minutes = models.PositiveIntegerField(default=180)
    prep_start_date = models.DateField(default=date(2026, 12, 15))
    prep_end_date = models.DateField(default=date(2027, 3, 31))
    theme_preference = models.CharField(
        max_length=10,
        choices=THEME_CHOICES,
        default="light",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.username


class Subject(models.Model):
    """Core preparation subjects (DSA, Python, Django + DRF, SQL + PostgreSQL)."""

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    daily_minutes = models.PositiveSmallIntegerField()
    color = models.CharField(max_length=32, default="#2563eb")
    order = models.PositiveSmallIntegerField(default=1)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.name} ({self.daily_minutes}m/day)"


class Topic(models.Model):
    """Structured syllabus topic with rich learning, coding, and interview details."""

    DIFFICULTY_CHOICES = [
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
    ]

    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="topics",
    )
    category = models.CharField(max_length=120, db_index=True)
    title = models.CharField(max_length=220)
    slug = models.SlugField(max_length=240, unique=True)
    order = models.PositiveIntegerField(default=1)
    difficulty = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default="medium",
    )
    what_to_learn = models.TextField()
    why_important = models.TextField()
    real_world_usage = models.TextField()
    subtopics = models.JSONField(default=list, blank=True)
    practical_task = models.TextField()
    interview_questions = models.JSONField(default=list, blank=True)
    dsa_details = models.JSONField(default=dict, blank=True)
    orm_details = models.JSONField(default=dict, blank=True)
    sql_details = models.JSONField(default=dict, blank=True)
    python_details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["subject__order", "order", "id"]
        indexes = [
            models.Index(fields=["subject", "category", "order"]),
        ]

    def __str__(self):
        return f"[{self.subject.name}] {self.title}"


class DailyStudyPlan(models.Model):
    """Represents a single day in the Dec 15, 2026 - Mar 31, 2027 preparation schedule."""

    date = models.DateField(unique=True, db_index=True)
    day_number = models.PositiveSmallIntegerField(unique=True)
    title = models.CharField(max_length=220)
    week_number = models.PositiveSmallIntegerField(db_index=True)
    month_key = models.CharField(max_length=7, db_index=True)
    month_label = models.CharField(max_length=32)
    is_sunday = models.BooleanField(default=False)
    is_month_end = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return f"Day {self.day_number} ({self.date}): {self.title}"


class StudyTask(models.Model):
    """Daily subject study block (4 per day: DSA 60m, Python 45m, Django 45m, SQL 30m)."""

    daily_plan = models.ForeignKey(
        DailyStudyPlan,
        on_delete=models.CASCADE,
        related_name="tasks",
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="study_tasks",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.CASCADE,
        related_name="study_tasks",
    )
    title = models.CharField(max_length=220)
    order = models.PositiveSmallIntegerField(default=1)
    duration_minutes = models.PositiveSmallIntegerField()
    subtopics = models.JSONField(default=list, blank=True)
    what_to_learn = models.TextField()
    why_important = models.TextField()
    real_world_usage = models.TextField()
    practical_task = models.TextField()
    interview_questions = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["daily_plan__date", "order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["daily_plan", "subject"],
                name="unique_daily_subject_task",
            ),
        ]
        indexes = [
            models.Index(fields=["daily_plan", "order"]),
        ]

    def __str__(self):
        return f"{self.daily_plan.date} - {self.subject.name}: {self.title}"


class TaskCompletion(models.Model):
    """Tracks user completion and confidence level for each StudyTask."""

    CONFIDENCE_CHOICES = [
        ("understood", "Understood"),
        ("needs_practice", "Needs Practice"),
        ("struggled", "Struggled"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="task_completions",
    )
    study_task = models.ForeignKey(
        StudyTask,
        on_delete=models.CASCADE,
        related_name="completions",
    )
    is_completed = models.BooleanField(default=False, db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    completed_date = models.DateField(null=True, blank=True, db_index=True)
    actual_minutes = models.PositiveIntegerField(default=0)
    confidence_level = models.CharField(
        max_length=20,
        choices=CONFIDENCE_CHOICES,
        default="understood",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "study_task"],
                name="unique_user_study_task_completion",
            ),
        ]
        indexes = [
            models.Index(fields=["user", "is_completed", "completed_date"]),
        ]

    def __str__(self):
        status = "Done" if self.is_completed else "Pending"
        return f"{self.user.username} | {self.study_task} ({status})"


class RevisionTask(models.Model):
    """Spaced revision tasks generated automatically after completing a topic."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="revisions",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.CASCADE,
        related_name="revisions",
    )
    study_task = models.ForeignKey(
        StudyTask,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="revisions",
    )
    revision_number = models.PositiveSmallIntegerField()
    interval_days = models.PositiveSmallIntegerField()
    interval_label = models.CharField(max_length=100)
    original_completion_date = models.DateField()
    scheduled_date = models.DateField(db_index=True)
    is_completed = models.BooleanField(default=False, db_index=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    priority_boost = models.BooleanField(default=False, db_index=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-priority_boost", "scheduled_date", "revision_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "topic", "revision_number"],
                name="unique_user_topic_revision_number",
            ),
        ]
        indexes = [
            models.Index(fields=["user", "scheduled_date", "is_completed"]),
        ]

    def __str__(self):
        return (
            f"{self.user.username} | Rev {self.revision_number} - "
            f"{self.topic.title} on {self.scheduled_date}"
        )


class WeeklyAssessment(models.Model):
    """Sunday weekly assessment covering DSA, Python, Django, SQL, and mistakes."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="weekly_assessments",
    )
    week_number = models.PositiveSmallIntegerField()
    week_start_date = models.DateField()
    week_end_date = models.DateField()
    sunday_date = models.DateField(db_index=True)
    title = models.CharField(max_length=200)
    dsa_practice_prompts = models.JSONField(default=list, blank=True)
    python_interview_questions = models.JSONField(default=list, blank=True)
    django_interview_questions = models.JSONField(default=list, blank=True)
    sql_practice_questions = models.JSONField(default=list, blank=True)
    dsa_score = models.PositiveSmallIntegerField(null=True, blank=True)
    python_score = models.PositiveSmallIntegerField(null=True, blank=True)
    django_score = models.PositiveSmallIntegerField(null=True, blank=True)
    sql_score = models.PositiveSmallIntegerField(null=True, blank=True)
    overall_score = models.FloatField(null=True, blank=True)
    mistake_review_notes = models.TextField(blank=True)
    next_week_focus = models.TextField(blank=True)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["week_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "week_number"],
                name="unique_user_week_assessment",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} | Week {self.week_number} ({self.sunday_date})"


class MonthlyAssessment(models.Model):
    """End-of-month assessment summarizing progress, weak/strong topics, and revisions."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="monthly_assessments",
    )
    month_key = models.CharField(max_length=7)
    month_label = models.CharField(max_length=40)
    start_date = models.DateField()
    end_date = models.DateField()
    reflection_notes = models.TextField(blank=True)
    action_plan = models.TextField(blank=True)
    self_rating = models.PositiveSmallIntegerField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["start_date"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "month_key"],
                name="unique_user_month_assessment",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} | {self.month_label}"


class Mistake(models.Model):
    """Tracks mistakes made during practice, with independent resolution enforcement."""

    STATUS_CHOICES = [
        ("unresolved", "Unresolved"),
        ("reattempted", "Reattempted"),
        ("resolved", "Resolved"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="mistakes",
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="mistakes",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="mistakes",
    )
    question_or_topic = models.CharField(max_length=255)
    incorrect_approach = models.TextField()
    correct_approach = models.TextField()
    why_mistake_happened = models.TextField()
    missed_pattern = models.CharField(max_length=150, blank=True)
    date = models.DateField(default=date.today, db_index=True)
    reattempt_status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="unresolved",
        db_index=True,
    )
    solved_independently = models.BooleanField(default=False)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["user", "subject", "reattempt_status"]),
        ]

    def __str__(self):
        return f"{self.question_or_topic} ({self.reattempt_status})"


class PersonalNote(models.Model):
    """Personal study notes linked to a study task, topic, or subject."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notes",
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notes",
    )
    topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notes",
    )
    study_task = models.ForeignKey(
        StudyTask,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notes",
    )
    title = models.CharField(max_length=200, blank=True)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-id"]

    def __str__(self):
        return self.title or f"Note #{self.id} ({self.user.username})"


class ProjectTask(models.Model):
    """Practical backend project checklist (Job Application Tracker in DRF)."""

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="project_tasks",
    )
    phase = models.CharField(max_length=120)
    order = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=220)
    description = models.TextField()
    acceptance_criteria = models.JSONField(default=list, blank=True)
    linked_topic = models.ForeignKey(
        Topic,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="project_tasks",
    )
    linked_study_date = models.DateField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "order"],
                name="unique_user_project_task_order",
            ),
        ]

    def __str__(self):
        return f"Step {self.order}: {self.title}"
