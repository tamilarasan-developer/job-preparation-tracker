"""
Syllabus browser, topic search, subject progress, and full topic details.
"""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import (
    Mistake,
    PersonalNote,
    RevisionTask,
    StudyTask,
    Subject,
    TaskCompletion,
    Topic,
)
from tracker.serializers import (
    MistakeSerializer,
    PersonalNoteSerializer,
    RevisionTaskSerializer,
    SubjectSerializer,
    TopicSummarySerializer,
)


class SyllabusSubjectListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        subjects = Subject.objects.all().order_by("order")
        data = []
        for subj in subjects:
            total = StudyTask.objects.filter(subject=subj).count()
            done = TaskCompletion.objects.filter(
                user=request.user, is_completed=True, study_task__subject=subj
            ).count()
            item = SubjectSerializer(subj).data
            item["completed_tasks"] = done
            item["total_tasks"] = total
            item["percentage"] = round((done / total) * 100, 1) if total else 0.0
            data.append(item)
        return Response({"subjects": data}, status=status.HTTP_200_OK)


class SyllabusTopicListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        subject_slug = request.query_params.get("subject")
        category = request.query_params.get("category")
        status_filter = request.query_params.get("status")
        search = (request.query_params.get("search") or "").strip()

        topics_qs = Topic.objects.select_related("subject").prefetch_related("study_tasks__daily_plan")

        if subject_slug and subject_slug != "all":
            topics_qs = topics_qs.filter(subject__slug=subject_slug)
        if category and category != "all":
            topics_qs = topics_qs.filter(category__iexact=category)
        if search:
            topics_qs = topics_qs.filter(
                Q(title__icontains=search)
                | Q(category__icontains=search)
                | Q(what_to_learn__icontains=search)
                | Q(practical_task__icontains=search)
            )

        completions_by_topic = {}
        for comp in TaskCompletion.objects.filter(user=request.user).select_related("study_task"):
            t_id = comp.study_task.topic_id
            prev = completions_by_topic.get(t_id)
            if prev is None or comp.is_completed or comp.confidence_level == "struggled":
                completions_by_topic[t_id] = comp

        unresolved_mistake_topics = set(
            Mistake.objects.filter(
                user=request.user,
                topic__isnull=False,
                reattempt_status__in=["unresolved", "reattempted"],
            ).values_list("topic_id", flat=True)
        )

        results = []
        for topic in topics_qs:
            comp = completions_by_topic.get(topic.id)
            is_done = bool(comp and comp.is_completed)
            confidence = comp.confidence_level if comp else "not_started"
            is_struggled = confidence == "struggled" or topic.id in unresolved_mistake_topics

            if status_filter == "completed" and not is_done:
                continue
            if status_filter == "pending" and is_done:
                continue
            if status_filter == "struggled" and not is_struggled:
                continue

            scheduled_dates = sorted(str(st.daily_plan.date) for st in topic.study_tasks.all())
            first_task = next(iter(topic.study_tasks.all()), None)

            results.append(
                {
                    "id": topic.id,
                    "subject_id": topic.subject_id,
                    "subject_name": topic.subject.name,
                    "subject_slug": topic.subject.slug,
                    "subject_color": topic.subject.color,
                    "category": topic.category,
                    "title": topic.title,
                    "slug": topic.slug,
                    "difficulty": topic.difficulty,
                    "subtopics": topic.subtopics,
                    "what_to_learn": topic.what_to_learn,
                    "is_completed": is_done,
                    "confidence_level": confidence,
                    "is_struggled": is_struggled,
                    "scheduled_dates": scheduled_dates,
                    "primary_task_id": first_task.id if first_task else None,
                    "has_dsa_details": bool(topic.dsa_details),
                    "has_orm_details": bool(topic.orm_details),
                }
            )

        categories = sorted({t["category"] for t in results})
        return Response({"topics": results, "categories": categories}, status=status.HTTP_200_OK)


class SyllabusTopicDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, topic_id):
        topic = get_object_or_404(Topic.objects.select_related("subject"), id=topic_id)
        data = TopicSummarySerializer(topic).data

        study_tasks = StudyTask.objects.filter(topic=topic).select_related("daily_plan").order_by("daily_plan__date")
        completions = TaskCompletion.objects.filter(user=request.user, study_task__in=study_tasks)
        comp = completions.filter(is_completed=True).first() or completions.first()

        data["is_completed"] = bool(comp and comp.is_completed)
        data["confidence_level"] = comp.confidence_level if comp else "not_started"
        data["scheduled_sessions"] = [
            {
                "task_id": st.id,
                "date": str(st.daily_plan.date),
                "day_number": st.daily_plan.day_number,
                "duration_minutes": st.duration_minutes,
            }
            for st in study_tasks
        ]
        data["revisions"] = RevisionTaskSerializer(
            RevisionTask.objects.filter(user=request.user, topic=topic).order_by("revision_number"),
            many=True,
        ).data
        data["mistakes"] = MistakeSerializer(
            Mistake.objects.filter(user=request.user, topic=topic),
            many=True,
        ).data
        data["notes"] = PersonalNoteSerializer(
            PersonalNote.objects.filter(user=request.user, topic=topic),
            many=True,
        ).data
        return Response(data, status=status.HTTP_200_OK)
