"""
URL routing for all tracker API endpoints.
"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from tracker.views.assessment_views import (
    MonthlyAssessmentDetailView,
    MonthlyAssessmentListView,
    WeeklyAssessmentDetailView,
    WeeklyAssessmentListView,
)
from tracker.views.auth_views import (
    ChangePasswordView,
    DeleteAccountView,
    LoginView,
    ProfileView,
    RegisterView,
)
from tracker.views.calendar_views import (
    CalendarDayDetailView,
    CalendarMonthView,
    TaskDetailUpdateView,
    TaskToggleCompletionView,
    TopicConfidenceUpdateView,
)
from tracker.views.dashboard_views import DashboardView, HealthCheckView
from tracker.views.mistake_views import MistakeDetailView, MistakeListCreateView
from tracker.views.note_views import PersonalNoteDetailView, PersonalNoteListCreateView
from tracker.views.project_views import ProjectTaskDetailView, ProjectTaskListView
from tracker.views.revision_views import RevisionCompleteToggleView, RevisionListView
from tracker.views.settings_views import ExportProgressView, ResetProgressView
from tracker.views.syllabus_views import (
    SyllabusSubjectListView,
    SyllabusTopicDetailView,
    SyllabusTopicListView,
)

urlpatterns = [
    # Health & Dashboard
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),

    # Authentication
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("auth/me/", ProfileView.as_view(), name="auth-profile"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("auth/delete-account/", DeleteAccountView.as_view(), name="auth-delete-account"),

    # Calendar & Daily Tasks
    path("calendar/", CalendarMonthView.as_view(), name="calendar-month"),
    path("calendar/<str:date_str>/", CalendarDayDetailView.as_view(), name="calendar-day-detail"),
    path("tasks/<int:task_id>/toggle-completion/", TaskToggleCompletionView.as_view(), name="task-toggle-completion"),
    path("tasks/<int:task_id>/", TaskDetailUpdateView.as_view(), name="task-detail-update"),
    path("topics/<int:topic_id>/confidence/", TopicConfidenceUpdateView.as_view(), name="topic-confidence-update"),

    # Syllabus & Search
    path("syllabus/subjects/", SyllabusSubjectListView.as_view(), name="syllabus-subjects"),
    path("syllabus/topics/", SyllabusTopicListView.as_view(), name="syllabus-topics"),
    path("syllabus/topics/<int:topic_id>/", SyllabusTopicDetailView.as_view(), name="syllabus-topic-detail"),

    # Revisions
    path("revisions/", RevisionListView.as_view(), name="revisions-list"),
    path("revisions/<int:revision_id>/complete/", RevisionCompleteToggleView.as_view(), name="revision-complete"),

    # Weekly & Monthly Assessments
    path("assessments/weekly/", WeeklyAssessmentListView.as_view(), name="weekly-assessments-list"),
    path("assessments/weekly/<int:assessment_id>/", WeeklyAssessmentDetailView.as_view(), name="weekly-assessment-detail"),
    path("assessments/monthly/", MonthlyAssessmentListView.as_view(), name="monthly-assessments-list"),
    path("assessments/monthly/<int:assessment_id>/", MonthlyAssessmentDetailView.as_view(), name="monthly-assessment-detail"),

    # Mistakes & Notes
    path("mistakes/", MistakeListCreateView.as_view(), name="mistakes-list-create"),
    path("mistakes/<int:pk>/", MistakeDetailView.as_view(), name="mistakes-detail"),
    path("notes/", PersonalNoteListCreateView.as_view(), name="notes-list-create"),
    path("notes/<int:pk>/", PersonalNoteDetailView.as_view(), name="notes-detail"),

    # Practical Backend Project
    path("project-tasks/", ProjectTaskListView.as_view(), name="project-tasks-list"),
    path("project-tasks/<int:project_task_id>/", ProjectTaskDetailView.as_view(), name="project-task-detail"),

    # Settings: Export & Reset
    path("settings/export/", ExportProgressView.as_view(), name="settings-export"),
    path("settings/reset-progress/", ResetProgressView.as_view(), name="settings-reset-progress"),
]
