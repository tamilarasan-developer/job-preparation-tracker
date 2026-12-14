"""
Export progress (CSV / JSON) and Reset Progress with explicit confirmation.
"""
from django.db import transaction
from django.http import HttpResponse, JsonResponse
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import (
    Mistake,
    MonthlyAssessment,
    PersonalNote,
    ProjectTask,
    RevisionTask,
    TaskCompletion,
    WeeklyAssessment,
)
from tracker.services.export_service import build_csv_export, build_json_export
from tracker.services.user_setup_service import provision_user_workspace


class ExportProgressView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        export_format = (request.query_params.get("format") or "json").lower()
        if export_format == "csv":
            csv_text = build_csv_export(request.user)
            resp = HttpResponse(csv_text, content_type="text/csv; charset=utf-8")
            resp["Content-Disposition"] = 'attachment; filename="job_prep_progress.csv"'
            return resp
        if export_format == "json":
            payload = build_json_export(request.user)
            resp = JsonResponse(payload, json_dumps_params={"indent": 2})
            resp["Content-Disposition"] = 'attachment; filename="job_prep_progress.json"'
            return resp
        return Response(
            {"detail": "Unsupported export format. Use 'json' or 'csv'."},
            status=status.HTTP_400_BAD_REQUEST,
        )


class ResetProgressView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        confirmation = (request.data.get("confirmation") or "").strip()
        if confirmation != "RESET":
            return Response(
                {"detail": "Please confirm reset by sending confirmation='RESET'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user
        TaskCompletion.objects.filter(user=user).delete()
        RevisionTask.objects.filter(user=user).delete()
        Mistake.objects.filter(user=user).delete()
        PersonalNote.objects.filter(user=user).delete()
        WeeklyAssessment.objects.filter(user=user).delete()
        MonthlyAssessment.objects.filter(user=user).delete()
        ProjectTask.objects.filter(user=user).delete()

        provision_user_workspace(user)

        return Response(
            {"detail": "All personal progress, revisions, mistakes, notes, and assessments have been reset."},
            status=status.HTTP_200_OK,
        )
