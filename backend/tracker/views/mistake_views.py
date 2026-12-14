"""
Mistake Tracker CRUD endpoints with subject/unresolved filters and priority sync.
"""
from django.db.models import Q
from rest_framework import generics, permissions

from tracker.models import Mistake
from tracker.serializers import MistakeSerializer
from tracker.services.revision_service import sync_topic_priority


class MistakeListCreateView(generics.ListCreateAPIView):
    serializer_class = MistakeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Mistake.objects.filter(user=self.request.user).select_related("subject", "topic")
        subject_slug = self.request.query_params.get("subject")
        status_filter = self.request.query_params.get("status")
        unresolved_only = self.request.query_params.get("unresolved_only")
        search = (self.request.query_params.get("search") or "").strip()

        if subject_slug and subject_slug != "all":
            qs = qs.filter(subject__slug=subject_slug)
        if unresolved_only in ("true", "1", "yes"):
            qs = qs.filter(reattempt_status__in=["unresolved", "reattempted"])
        elif status_filter and status_filter != "all":
            qs = qs.filter(reattempt_status=status_filter)
        if search:
            qs = qs.filter(
                Q(question_or_topic__icontains=search)
                | Q(missed_pattern__icontains=search)
                | Q(why_mistake_happened__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        mistake = serializer.save(user=self.request.user)
        sync_topic_priority(self.request.user, mistake.topic)


class MistakeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MistakeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Mistake.objects.filter(user=self.request.user).select_related("subject", "topic")

    def perform_update(self, serializer):
        mistake = serializer.save()
        sync_topic_priority(self.request.user, mistake.topic)

    def perform_destroy(self, instance):
        topic = instance.topic
        instance.delete()
        sync_topic_priority(self.request.user, topic)
