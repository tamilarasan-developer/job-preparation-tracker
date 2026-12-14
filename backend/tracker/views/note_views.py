"""
Personal notes CRUD endpoints.
"""
from django.db.models import Q
from rest_framework import generics, permissions

from tracker.models import PersonalNote
from tracker.serializers import PersonalNoteSerializer


class PersonalNoteListCreateView(generics.ListCreateAPIView):
    serializer_class = PersonalNoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = PersonalNote.objects.filter(user=self.request.user).select_related("subject", "topic", "study_task")
        subject_slug = self.request.query_params.get("subject")
        topic_id = self.request.query_params.get("topic")
        study_task_id = self.request.query_params.get("study_task")
        search = (self.request.query_params.get("search") or "").strip()

        if subject_slug and subject_slug != "all":
            qs = qs.filter(subject__slug=subject_slug)
        if topic_id:
            qs = qs.filter(topic_id=topic_id)
        if study_task_id:
            qs = qs.filter(study_task_id=study_task_id)
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(content__icontains=search))
        return qs

    def perform_create(self, serializer):
        study_task = serializer.validated_data.get("study_task")
        subject = serializer.validated_data.get("subject")
        topic = serializer.validated_data.get("topic")
        if study_task and not subject:
            subject = study_task.subject
        if study_task and not topic:
            topic = study_task.topic
        serializer.save(user=self.request.user, subject=subject, topic=topic)


class PersonalNoteDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PersonalNoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PersonalNote.objects.filter(user=self.request.user).select_related("subject", "topic")
