"""
DRF serializers for authentication, study plans, revisions, assessments, mistakes, notes, and project tasks.
"""
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from rest_framework import serializers

from tracker.models import (
    DailyStudyPlan,
    Mistake,
    MonthlyAssessment,
    PersonalNote,
    ProjectTask,
    RevisionTask,
    StudyTask,
    Subject,
    TaskCompletion,
    Topic,
    User,
    WeeklyAssessment,
)
from tracker.services.user_setup_service import provision_user_workspace


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "target_role",
            "experience_years",
            "target_companies",
            "daily_study_minutes",
            "prep_start_date",
            "prep_end_date",
            "theme_preference",
            "is_staff",
            "is_superuser",
        ]
        read_only_fields = [
            "id",
            "username",
            "email",
            "prep_start_date",
            "prep_end_date",
            "is_staff",
            "is_superuser",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "password_confirm",
            "first_name",
            "last_name",
            "target_role",
            "experience_years",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        provision_user_workspace(user)
        return user


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ["id", "name", "slug", "daily_minutes", "color", "order", "description"]


class TopicSummarySerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_slug = serializers.CharField(source="subject.slug", read_only=True)
    subject_color = serializers.CharField(source="subject.color", read_only=True)

    class Meta:
        model = Topic
        fields = [
            "id",
            "subject",
            "subject_name",
            "subject_slug",
            "subject_color",
            "category",
            "title",
            "slug",
            "order",
            "difficulty",
            "subtopics",
            "what_to_learn",
            "why_important",
            "real_world_usage",
            "practical_task",
            "interview_questions",
            "dsa_details",
            "orm_details",
            "sql_details",
            "python_details",
        ]


class PersonalNoteSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    topic_title = serializers.CharField(source="topic.title", read_only=True)

    class Meta:
        model = PersonalNote
        fields = [
            "id",
            "subject",
            "subject_name",
            "topic",
            "topic_title",
            "study_task",
            "title",
            "content",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_content(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Note content cannot be empty.")
        return value.strip()


class StudyTaskUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyTask
        fields = [
            "title",
            "duration_minutes",
            "subtopics",
            "what_to_learn",
            "why_important",
            "real_world_usage",
            "practical_task",
            "interview_questions",
        ]

    def validate_duration_minutes(self, value):
        if value < 5 or value > 240:
            raise serializers.ValidationError("Duration must be between 5 and 240 minutes.")
        return value


class RevisionTaskSerializer(serializers.ModelSerializer):
    topic_title = serializers.CharField(source="topic.title", read_only=True)
    topic_slug = serializers.CharField(source="topic.slug", read_only=True)
    topic_category = serializers.CharField(source="topic.category", read_only=True)
    subject_id = serializers.IntegerField(source="topic.subject_id", read_only=True)
    subject_name = serializers.CharField(source="topic.subject.name", read_only=True)
    subject_slug = serializers.CharField(source="topic.subject.slug", read_only=True)
    subject_color = serializers.CharField(source="topic.subject.color", read_only=True)
    practical_task = serializers.CharField(source="topic.practical_task", read_only=True)
    what_to_learn = serializers.CharField(source="topic.what_to_learn", read_only=True)
    pattern_name = serializers.SerializerMethodField()
    revision_method = serializers.SerializerMethodField()
    revision_instructions = serializers.SerializerMethodField()

    class Meta:
        model = RevisionTask
        fields = [
            "id",
            "topic",
            "topic_title",
            "topic_slug",
            "topic_category",
            "subject_id",
            "subject_name",
            "subject_slug",
            "subject_color",
            "study_task",
            "revision_number",
            "interval_days",
            "interval_label",
            "original_completion_date",
            "scheduled_date",
            "is_completed",
            "completed_at",
            "priority_boost",
            "notes",
            "practical_task",
            "what_to_learn",
            "pattern_name",
            "revision_method",
            "revision_instructions",
        ]

    def get_pattern_name(self, obj):
        dsa = obj.topic.dsa_details or {}
        return dsa.get("pattern_name") or obj.topic.category

    def get_revision_method(self, obj):
        methods = {
            1: "Round 1 (Next Day — Active Recall): Explain the concept out loud without notes and rewrite the core code/query from a blank editor.",
            2: "Round 2 (After 3 Days — Pattern & Edge Cases): Identify why this pattern fits, dry-run boundary cases (empty, duplicates, negatives/NULLs).",
            3: "Round 3 (After 7 Days — Timed Practice + Variant): Solve cleanly under 15 minutes and complete 1 similar practice variation.",
            4: "Round 4 (After 14 Days — Interview Explanation): Explain brute-force vs optimal, Time/Space complexity, or ORM SQL equivalent as in a real interview.",
            5: "Round 5 (After 30 Days — Long-Term Mastery Check): Verify instant pattern recognition; if stuck, log it in Mistake Tracker before completing.",
        }
        return methods.get(obj.revision_number, methods[1])

    def get_revision_instructions(self, obj):
        return [
            "Try to explain the concept without notes.",
            "Write the code without looking at the previous solution.",
            "Solve one related question.",
            "Record mistakes in the Mistake Tracker if unable to solve.",
        ]


class MistakeSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_slug = serializers.CharField(source="subject.slug", read_only=True)
    subject_color = serializers.CharField(source="subject.color", read_only=True)
    topic_title = serializers.CharField(source="topic.title", read_only=True)

    class Meta:
        model = Mistake
        fields = [
            "id",
            "subject",
            "subject_name",
            "subject_slug",
            "subject_color",
            "topic",
            "topic_title",
            "question_or_topic",
            "incorrect_approach",
            "correct_approach",
            "why_mistake_happened",
            "missed_pattern",
            "date",
            "reattempt_status",
            "solved_independently",
            "resolved_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "resolved_at", "created_at", "updated_at"]

    def validate(self, attrs):
        status = attrs.get(
            "reattempt_status",
            self.instance.reattempt_status if self.instance else "unresolved",
        )
        solved_independently = attrs.get(
            "solved_independently",
            self.instance.solved_independently if self.instance else False,
        )
        if status == "resolved" and not solved_independently:
            raise serializers.ValidationError(
                {
                    "solved_independently": (
                        "You can mark a mistake as resolved only after confirming "
                        "you solved it again independently."
                    )
                }
            )
        return attrs

    def create(self, validated_data):
        if validated_data.get("reattempt_status") == "resolved":
            validated_data["resolved_at"] = timezone.now()
        return super().create(validated_data)

    def update(self, instance, validated_data):
        new_status = validated_data.get("reattempt_status", instance.reattempt_status)
        if new_status == "resolved" and instance.resolved_at is None:
            validated_data["resolved_at"] = timezone.now()
        elif new_status != "resolved":
            validated_data["resolved_at"] = None
        return super().update(instance, validated_data)


class WeeklyAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = WeeklyAssessment
        fields = [
            "id",
            "week_number",
            "week_start_date",
            "week_end_date",
            "sunday_date",
            "title",
            "dsa_practice_prompts",
            "python_interview_questions",
            "django_interview_questions",
            "sql_practice_questions",
            "dsa_score",
            "python_score",
            "django_score",
            "sql_score",
            "overall_score",
            "mistake_review_notes",
            "next_week_focus",
            "is_completed",
            "completed_at",
        ]
        read_only_fields = [
            "id",
            "week_number",
            "week_start_date",
            "week_end_date",
            "sunday_date",
            "title",
            "dsa_practice_prompts",
            "python_interview_questions",
            "django_interview_questions",
            "sql_practice_questions",
            "overall_score",
            "completed_at",
        ]

    def validate(self, attrs):
        for field in ("dsa_score", "python_score", "django_score", "sql_score"):
            val = attrs.get(field)
            if val is not None and (val < 0 or val > 100):
                raise serializers.ValidationError({field: "Score must be between 0 and 100."})
        return attrs

    def update(self, instance, validated_data):
        for attr, val in validated_data.items():
            setattr(instance, attr, val)

        scores = [
            s
            for s in (
                instance.dsa_score,
                instance.python_score,
                instance.django_score,
                instance.sql_score,
            )
            if s is not None
        ]
        instance.overall_score = round(sum(scores) / len(scores), 1) if scores else None
        if instance.is_completed and instance.completed_at is None:
            instance.completed_at = timezone.now()
        elif not instance.is_completed:
            instance.completed_at = None
        instance.save()
        return instance


class MonthlyAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = MonthlyAssessment
        fields = [
            "id",
            "month_key",
            "month_label",
            "start_date",
            "end_date",
            "reflection_notes",
            "action_plan",
            "self_rating",
            "is_completed",
            "completed_at",
        ]
        read_only_fields = ["id", "month_key", "month_label", "start_date", "end_date", "completed_at"]

    def validate_self_rating(self, value):
        if value is not None and (value < 1 or value > 10):
            raise serializers.ValidationError("Self rating must be between 1 and 10.")
        return value

    def update(self, instance, validated_data):
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        if instance.is_completed and instance.completed_at is None:
            instance.completed_at = timezone.now()
        elif not instance.is_completed:
            instance.completed_at = None
        instance.save()
        return instance


class ProjectTaskSerializer(serializers.ModelSerializer):
    linked_topic_title = serializers.CharField(source="linked_topic.title", read_only=True)

    class Meta:
        model = ProjectTask
        fields = [
            "id",
            "phase",
            "order",
            "title",
            "description",
            "acceptance_criteria",
            "linked_topic",
            "linked_topic_title",
            "linked_study_date",
            "is_completed",
            "completed_at",
            "notes",
        ]
        read_only_fields = [
            "id",
            "phase",
            "order",
            "title",
            "description",
            "acceptance_criteria",
            "linked_topic",
            "linked_study_date",
            "completed_at",
        ]

    def update(self, instance, validated_data):
        is_completed = validated_data.get("is_completed", instance.is_completed)
        instance.is_completed = is_completed
        if "notes" in validated_data:
            instance.notes = validated_data["notes"]
        if is_completed and instance.completed_at is None:
            instance.completed_at = timezone.now()
        elif not is_completed:
            instance.completed_at = None
        instance.save()
        return instance
