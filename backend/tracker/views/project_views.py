"""
Practical Backend Project (Job Application Tracker in DRF) checklist views.
"""
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import ProjectTask
from tracker.serializers import ProjectTaskSerializer
from tracker.services.user_setup_service import provision_user_workspace


class ProjectTaskListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        tasks = ProjectTask.objects.filter(user=request.user).select_related("linked_topic").order_by("order")
        if not tasks.exists():
            provision_user_workspace(request.user)
            tasks = ProjectTask.objects.filter(user=request.user).select_related("linked_topic").order_by("order")

        total = tasks.count()
        completed = tasks.filter(is_completed=True).count()
        pct = round((completed / total) * 100, 1) if total else 0.0

        return Response(
            {
                "project_name": "Job Application Tracker (Django REST Framework)",
                "total_steps": total,
                "completed_steps": completed,
                "progress_pct": pct,
                "tasks": ProjectTaskSerializer(tasks, many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class ProjectTaskDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, project_task_id):
        task = get_object_or_404(ProjectTask, id=project_task_id, user=request.user)
        serializer = ProjectTaskSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
