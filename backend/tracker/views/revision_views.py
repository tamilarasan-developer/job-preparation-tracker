"""
Automatic revision queue, overdue separation, and manual revision completion.
"""
from datetime import date
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import RevisionTask
from tracker.serializers import RevisionTaskSerializer


class RevisionListView(APIView):
    """Return revisions separated into overdue, due_today, upcoming, and completed."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        ref_date_str = request.query_params.get("date")
        ref_date = timezone.localdate()
        if ref_date_str:
            try:
                ref_date = date.fromisoformat(ref_date_str)
            except ValueError:
                return Response(
                    {"detail": "Invalid date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        subject_slug = request.query_params.get("subject")
        qs = RevisionTask.objects.filter(user=request.user).select_related(
            "topic__subject", "study_task"
        )
        if subject_slug and subject_slug != "all":
            qs = qs.filter(topic__subject__slug=subject_slug)

        overdue_qs = qs.filter(is_completed=False, scheduled_date__lt=ref_date).order_by(
            "-priority_boost", "scheduled_date", "revision_number"
        )
        due_today_qs = qs.filter(is_completed=False, scheduled_date=ref_date).order_by(
            "-priority_boost", "revision_number"
        )
        upcoming_qs = qs.filter(is_completed=False, scheduled_date__gt=ref_date).order_by(
            "-priority_boost", "scheduled_date", "revision_number"
        )
        completed_qs = qs.filter(is_completed=True).order_by("-completed_at", "-scheduled_date")

        return Response(
            {
                "reference_date": str(ref_date),
                "counts": {
                    "overdue": overdue_qs.count(),
                    "due_today": due_today_qs.count(),
                    "upcoming": upcoming_qs.count(),
                    "completed": completed_qs.count(),
                    "priority_struggled": qs.filter(is_completed=False, priority_boost=True).count(),
                },
                "overdue": RevisionTaskSerializer(overdue_qs, many=True).data,
                "due_today": RevisionTaskSerializer(due_today_qs, many=True).data,
                "upcoming": RevisionTaskSerializer(upcoming_qs, many=True).data,
                "completed": RevisionTaskSerializer(completed_qs, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class RevisionCompleteToggleView(APIView):
    """Manually mark a revision task complete or incomplete (never auto-completed)."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, revision_id):
        revision = get_object_or_404(
            RevisionTask.objects.select_related("topic__subject"),
            id=revision_id,
            user=request.user,
        )

        if "is_completed" in request.data:
            new_completed = bool(request.data["is_completed"])
        else:
            new_completed = not revision.is_completed

        revision.is_completed = new_completed
        revision.completed_at = timezone.now() if new_completed else None
        if "notes" in request.data:
            revision.notes = request.data["notes"]
        revision.save()

        return Response(RevisionTaskSerializer(revision).data, status=status.HTTP_200_OK)
