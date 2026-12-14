"""
User workspace provisioning: weekly assessments, monthly assessments,
and the Job Application Tracker DRF project checklist.
"""
from datetime import date, timedelta
from django.db import transaction

from tracker.models import (
    DailyStudyPlan,
    MonthlyAssessment,
    ProjectTask,
    StudyTask,
    Topic,
    WeeklyAssessment,
)

PREP_START_DATE = date(2026, 12, 15)
PREP_END_DATE = date(2027, 3, 31)

PROJECT_CHECKLIST_STEPS = [
    {
        "order": 1,
        "phase": "Phase 1: Project Setup & PostgreSQL",
        "title": "Initialize Django & DRF project with PostgreSQL and .env",
        "description": (
            "Create the Job Application Tracker repository, configure virtual environment, "
            "install Django, DRF, SimpleJWT, psycopg2-binary, and django-dotenv, and connect to PostgreSQL."
        ),
        "acceptance_criteria": [
            "Virtual environment and requirements.txt configured",
            "PostgreSQL database created and connected via environment variables",
            "Custom User model configured before initial migration",
            "Django server runs cleanly with /admin accessible",
        ],
        "topic_slug_hint": "django-project-structure",
        "study_date": date(2026, 12, 15),
    },
    {
        "order": 2,
        "phase": "Phase 1: Project Setup & PostgreSQL",
        "title": "Design JobApplication & ApplicationStatusLog models",
        "description": (
            "Create normalized models for tracking company name, role, job URL, salary range, "
            "application date, status (Applied, Screening, Technical, HR, Offer, Rejected), and notes."
        ),
        "acceptance_criteria": [
            "Foreign key relationship from JobApplication to User",
            "Database indexes on (user, status) and application_date",
            "Unique constraint or validation preventing accidental duplicate submissions",
            "Initial migrations applied cleanly to PostgreSQL",
        ],
        "topic_slug_hint": "django-models",
        "study_date": date(2026, 12, 18),
    },
    {
        "order": 3,
        "phase": "Phase 2: Authentication & JWT",
        "title": "Implement User Registration, Login & JWT Authentication",
        "description": (
            "Build registration and login endpoints using Django REST Framework and SimpleJWT "
            "with access/refresh tokens and user profile retrieval."
        ),
        "acceptance_criteria": [
            "POST /api/auth/register/ hashes passwords securely and returns JWT tokens",
            "POST /api/auth/login/ validates credentials and issues access + refresh tokens",
            "POST /api/auth/token/refresh/ refreshes expired access tokens",
            "Private endpoints reject unauthenticated requests with HTTP 401",
        ],
        "topic_slug_hint": "drf-jwt",
        "study_date": date(2027, 1, 20),
    },
    {
        "order": 4,
        "phase": "Phase 3: Core CRUD APIs & Validation",
        "title": "Build JobApplication Serializers & Field Validation",
        "description": (
            "Create ModelSerializers with custom field-level and object-level validation "
            "(e.g., valid application date, non-empty company/role, valid status transitions)."
        ),
        "acceptance_criteria": [
            "ModelSerializer exposes clean read and write fields",
            "validate_application_date prevents future dates beyond reasonable threshold",
            "Clear JSON validation errors returned with HTTP 400",
        ],
        "topic_slug_hint": "drf-modelserializer",
        "study_date": date(2027, 1, 13),
    },
    {
        "order": 5,
        "phase": "Phase 3: Core CRUD APIs & Validation",
        "title": "Implement ViewSet, Router & Object-Level Permissions",
        "description": (
            "Use ModelViewSet and DefaultRouter for CRUD endpoints while enforcing "
            "IsAuthenticated and custom IsOwner permission so users only access their own applications."
        ),
        "acceptance_criteria": [
            "GET, POST, PUT, PATCH, DELETE /api/applications/ work end-to-end",
            "queryset filtered by request.user",
            "Accessing another user's application returns 404 or 403",
        ],
        "topic_slug_hint": "drf-viewsets",
        "study_date": date(2027, 1, 16),
    },
    {
        "order": 6,
        "phase": "Phase 4: Search, Filtering & Pagination",
        "title": "Add Filtering by Status/Date, Search & Ordering",
        "description": (
            "Integrate django-filter, SearchFilter, and OrderingFilter so users can filter by "
            "status, search by company/role, and sort by application date."
        ),
        "acceptance_criteria": [
            "?status=Technical filters applications accurately",
            "?search=Backend matches company or role case-insensitively",
            "?ordering=-application_date sorts newest first",
        ],
        "topic_slug_hint": "drf-filtering-searching",
        "study_date": date(2027, 1, 23),
    },
    {
        "order": 7,
        "phase": "Phase 4: Search, Filtering & Pagination",
        "title": "Configure Pagination & Optimize ORM Queries",
        "description": (
            "Configure PageNumberPagination for scalable list responses and use select_related, "
            "annotate, and aggregate to build an application analytics summary endpoint."
        ),
        "acceptance_criteria": [
            "Paginated response includes count, next, previous, and results",
            "GET /api/applications/stats/ aggregates counts per status using ORM annotate()",
            "No N+1 query bottlenecks verified via connection.queries / assertNumQueries",
        ],
        "topic_slug_hint": "drf-pagination",
        "study_date": date(2027, 1, 22),
    },
    {
        "order": 8,
        "phase": "Phase 5: Robustness, Error Handling & Security",
        "title": "Implement Custom Exception Handler & Rate Throttling",
        "description": (
            "Add a centralized DRF exception handler for uniform error JSON responses and "
            "configure UserRateThrottle / AnonRateThrottle to protect endpoints."
        ),
        "acceptance_criteria": [
            "400, 401, 403, 404, 429 errors return consistent JSON structure",
            "Auth and API endpoints enforce configurable throttle limits",
            "Atomic transactions wrap multi-step status updates",
        ],
        "topic_slug_hint": "drf-error-handling",
        "study_date": date(2027, 1, 25),
    },
    {
        "order": 9,
        "phase": "Phase 6: API Documentation & Automated Tests",
        "title": "Generate OpenAPI / Swagger Documentation with drf-spectacular",
        "description": (
            "Document every endpoint, request body, query parameter, and JWT bearer scheme "
            "using drf-spectacular Swagger UI."
        ),
        "acceptance_criteria": [
            "/api/schema/ serves valid OpenAPI 3 schema",
            "/api/docs/ renders interactive Swagger UI with JWT Authorize button",
        ],
        "topic_slug_hint": "drf-crud-apis",
        "study_date": date(2027, 1, 18),
    },
    {
        "order": 10,
        "phase": "Phase 6: API Documentation & Automated Tests",
        "title": "Write Comprehensive DRF APITestCase / Pytest Suite",
        "description": (
            "Write automated tests covering registration, JWT login, CRUD permissions, "
            "filtering, pagination, validation errors, and analytics aggregations."
        ),
        "acceptance_criteria": [
            "Tests isolate each user and verify 401/403 security boundaries",
            "Tests verify filtering, search, pagination, and status transitions",
            "All tests pass cleanly in CI / local test runner",
        ],
        "topic_slug_hint": "drf-api-testing",
        "study_date": date(2027, 1, 26),
    },
    {
        "order": 11,
        "phase": "Phase 7: Production Deployment",
        "title": "Configure Production Settings, Logging & Static Files",
        "description": (
            "Harden settings for production: DEBUG=False, ALLOWED_HOSTS, structured logging, "
            "CORS restrictions, and collectstatic."
        ),
        "acceptance_criteria": [
            "Zero hardcoded secrets in source code",
            "Structured console/file logging configured for Django & request errors",
            "manage.py check --deploy reviewed",
        ],
        "topic_slug_hint": "deploy-production-settings",
        "study_date": date(2027, 2, 10),
    },
    {
        "order": 12,
        "phase": "Phase 7: Production Deployment",
        "title": "Containerize Backend & PostgreSQL with Docker",
        "description": (
            "Write a clean Dockerfile and docker-compose.yml orchestrating Django + Gunicorn "
            "+ PostgreSQL + Nginx reverse proxy."
        ),
        "acceptance_criteria": [
            "Dockerfile builds slim Python image and runs Gunicorn",
            "docker-compose.yml starts Postgres + Django + Nginx cleanly",
            "Nginx proxies /api/ to Gunicorn and serves static files",
        ],
        "topic_slug_hint": "deploy-docker",
        "study_date": date(2027, 2, 7),
    },
]


@transaction.atomic
def provision_user_workspace(user):
    """
    Create WeeklyAssessments (every Sunday), MonthlyAssessments (Dec-Mar),
    and ProjectTask checklist items for a user if not already created.
    """
    _provision_weekly_assessments(user)
    _provision_monthly_assessments(user)
    _provision_project_tasks(user)


def _provision_weekly_assessments(user):
    sundays = list(
        DailyStudyPlan.objects.filter(is_sunday=True).order_by("date")
    )
    if not sundays:
        return

    for idx, sunday_plan in enumerate(sundays, start=1):
        sunday_date = sunday_plan.date
        week_start = max(PREP_START_DATE, sunday_date - timedelta(days=6))
        week_end = sunday_date

        week_tasks = (
            StudyTask.objects.filter(
                daily_plan__date__gte=week_start,
                daily_plan__date__lte=week_end,
            )
            .select_related("subject", "topic")
            .order_by("daily_plan__date", "order")
        )

        dsa_prompts = []
        python_qs = []
        django_qs = []
        sql_qs = []

        for task in week_tasks:
            slug = task.subject.slug
            qs = task.interview_questions or []
            if slug == "dsa":
                dsa_prompts.append(
                    {
                        "topic": task.topic.title,
                        "task": task.practical_task,
                        "pattern": (task.topic.dsa_details or {}).get("pattern_name", task.topic.category),
                    }
                )
            elif slug == "python" and qs:
                python_qs.append({"topic": task.topic.title, **qs[0]})
            elif slug == "django-drf" and qs:
                django_qs.append({"topic": task.topic.title, **qs[0]})
            elif slug == "sql-postgresql" and qs:
                sql_qs.append({"topic": task.topic.title, **qs[0]})

        WeeklyAssessment.objects.get_or_create(
            user=user,
            week_number=idx,
            defaults={
                "week_start_date": week_start,
                "week_end_date": week_end,
                "sunday_date": sunday_date,
                "title": f"Week {idx} Sunday Assessment ({week_start.strftime('%b %d')} – {week_end.strftime('%b %d, %Y')})",
                "dsa_practice_prompts": dsa_prompts[:4],
                "python_interview_questions": python_qs[:4],
                "django_interview_questions": django_qs[:4],
                "sql_practice_questions": sql_qs[:4],
            },
        )


def _provision_monthly_assessments(user):
    months = [
        ("2026-12", "December 2026", date(2026, 12, 15), date(2026, 12, 31)),
        ("2027-01", "January 2027", date(2027, 1, 1), date(2027, 1, 31)),
        ("2027-02", "February 2027", date(2027, 2, 1), date(2027, 2, 28)),
        ("2027-03", "March 2027", date(2027, 3, 1), date(2027, 3, 31)),
    ]
    for m_key, m_label, start_d, end_d in months:
        MonthlyAssessment.objects.get_or_create(
            user=user,
            month_key=m_key,
            defaults={
                "month_label": m_label,
                "start_date": start_d,
                "end_date": end_d,
            },
        )


def _provision_project_tasks(user):
    topics_by_slug = {t.slug: t for t in Topic.objects.all()}
    for step in PROJECT_CHECKLIST_STEPS:
        linked_topic = topics_by_slug.get(step["topic_slug_hint"])
        ProjectTask.objects.get_or_create(
            user=user,
            order=step["order"],
            defaults={
                "phase": step["phase"],
                "title": step["title"],
                "description": step["description"],
                "acceptance_criteria": step["acceptance_criteria"],
                "linked_topic": linked_topic,
                "linked_study_date": step["study_date"],
            },
        )
