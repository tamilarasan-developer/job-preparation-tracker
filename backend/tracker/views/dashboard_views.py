"""
Dashboard metrics and healthcheck endpoints.
"""
from datetime import date
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.services.analytics_service import get_dashboard_metrics


class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"status": "ok"}, status=status.HTTP_200_OK)


class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        date_param = request.query_params.get("date")
        ref_date = timezone.localdate()
        if date_param:
            try:
                ref_date = date.fromisoformat(date_param)
            except ValueError:
                return Response(
                    {"detail": "Invalid date format. Use YYYY-MM-DD."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        metrics = get_dashboard_metrics(request.user, ref_date=ref_date)
        return Response(metrics, status=status.HTTP_200_OK)
