"""
Weekly (Sunday) and Monthly assessment views with live PostgreSQL aggregations.
"""
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from tracker.models import MonthlyAssessment, WeeklyAssessment
from tracker.serializers import MonthlyAssessmentSerializer, WeeklyAssessmentSerializer
from tracker.services.analytics_service import (
    compute_all_weekly_live_stats,
    compute_monthly_live_stats,
    compute_weekly_live_stats,
)
from tracker.services.user_setup_service import provision_user_workspace


class WeeklyAssessmentListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        assessments = list(
            WeeklyAssessment.objects.filter(user=request.user).order_by("week_number")
        )
        if not assessments:
            provision_user_workspace(request.user)
            assessments = list(
                WeeklyAssessment.objects.filter(user=request.user).order_by("week_number")
            )

        stats_by_id = compute_all_weekly_live_stats(request.user, assessments)
        payload = []
        for item in assessments:
            row = WeeklyAssessmentSerializer(item).data
            row["live_stats"] = stats_by_id[item.id]
            payload.append(row)
        return Response({"weekly_assessments": payload}, status=status.HTTP_200_OK)


class WeeklyAssessmentDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, assessment_id):
        item = get_object_or_404(WeeklyAssessment, id=assessment_id, user=request.user)
        data = WeeklyAssessmentSerializer(item).data
        data["live_stats"] = compute_weekly_live_stats(request.user, item)
        return Response(data, status=status.HTTP_200_OK)

    def patch(self, request, assessment_id):
        item = get_object_or_404(WeeklyAssessment, id=assessment_id, user=request.user)
        serializer = WeeklyAssessmentSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        data = serializer.data
        data["live_stats"] = compute_weekly_live_stats(request.user, item)
        return Response(data, status=status.HTTP_200_OK)


class MonthlyAssessmentListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        assessments = MonthlyAssessment.objects.filter(user=request.user).order_by("start_date")
        if not assessments.exists():
            provision_user_workspace(request.user)
            assessments = MonthlyAssessment.objects.filter(user=request.user).order_by("start_date")

        payload = []
        for item in assessments:
            row = MonthlyAssessmentSerializer(item).data
            row["live_stats"] = compute_monthly_live_stats(request.user, item)
            payload.append(row)
        return Response({"monthly_assessments": payload}, status=status.HTTP_200_OK)


class MonthlyAssessmentDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, assessment_id):
        item = get_object_or_404(MonthlyAssessment, id=assessment_id, user=request.user)
        data = MonthlyAssessmentSerializer(item).data
        data["live_stats"] = compute_monthly_live_stats(request.user, item)
        return Response(data, status=status.HTTP_200_OK)

    def patch(self, request, assessment_id):
        item = get_object_or_404(MonthlyAssessment, id=assessment_id, user=request.user)
        serializer = MonthlyAssessmentSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        data = serializer.data
        data["live_stats"] = compute_monthly_live_stats(request.user, item)
        return Response(data, status=status.HTTP_200_OK)
