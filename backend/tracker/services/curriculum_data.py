"""
Builds the complete 107-day preparation curriculum from Dec 15, 2026 to Mar 31, 2027.
"""
from datetime import date, timedelta

from tracker.services.data_django import DJANGO_TOPICS
from tracker.services.data_dsa import DSA_TOPICS
from tracker.services.data_python import PYTHON_TOPICS
from tracker.services.data_sql import SQL_TOPICS

PREP_START_DATE = date(2026, 12, 15)
PREP_END_DATE = date(2027, 3, 31)

SUBJECTS_META = [
    {
        "name": "DSA",
        "slug": "dsa",
        "daily_minutes": 60,
        "color": "#4f46e5",
        "order": 1,
        "description": "Arrays, Hashing, Two Pointers, and interview problem-solving patterns (60 mins/day).",
    },
    {
        "name": "Python",
        "slug": "python",
        "daily_minutes": 45,
        "color": "#059669",
        "order": 2,
        "description": "Python fundamentals, OOP, intermediate internals, and backend Python (45 mins/day).",
    },
    {
        "name": "Django + DRF",
        "slug": "django-drf",
        "daily_minutes": 45,
        "color": "#d97706",
        "order": 3,
        "description": "Django core, ORM optimization, DRF APIs, deployment, and Job Tracker project (45 mins/day).",
    },
    {
        "name": "SQL + PostgreSQL",
        "slug": "sql-postgresql",
        "daily_minutes": 30,
        "color": "#0284c7",
        "order": 4,
        "description": "SQL querying, joins, CTEs, window functions, indexing, and EXPLAIN ANALYZE (30 mins/day).",
    },
]


def _extend_dsa_topics():
    """Return all 107 structured DSA curriculum topics (Phases 1, 2, 3 + phase reviews)."""
    return list(DSA_TOPICS)


def _extend_python_topics():
    """Extend 27 core Python topics with backend Python labs and mock drills for Days 28-107."""
    topics = list(PYTHON_TOPICS)
    labs = [
        ("Backend-Oriented Python", "Type Hints, Dataclasses & Clean Domain Models", ["typing (List, Dict, Optional, Protocol)", "@dataclass(frozen=True)", "mypy mental model"], "Write typed Python services that document contracts clearly and reduce runtime TypeErrors.", "Improves readability and catches data-shape mismatches early.", "Defining DTOs and service return types in backend modules.", "Convert a dictionary-based job application helper into a typed `@dataclass` with validation.", "from dataclasses import dataclass\n@dataclass(frozen=True)\nclass JobSummary:\n    company: str\n    role: str", "When should you use `@dataclass(frozen=True)`?", "When you need an immutable, optionally hashable value object."),
        ("Intermediate Python", "Collections & Itertools Power Tools (Counter, defaultdict, deque)", ["collections.Counter & defaultdict", "collections.deque O(1) pops", "itertools.groupby & islice"], "Leverage battle-tested standard library containers instead of reinventing dicts and queues.", "Frequent interview bonus for writing clean, fast Python.", "Rate-limiting sliding windows (`deque`) and grouping API records.", "Implement a sliding-window event counter using `collections.deque`.", "from collections import deque\nwindow = deque(maxlen=5)", "Why is `deque.popleft()` O(1) while `list.pop(0)` is O(n)?", "A Python list is a contiguous array requiring element shifting, whereas `deque` is a doubly-linked block structure."),
        ("Backend-Oriented Python", "Testing Python Code with Pytest, Fixtures & Mocking", ["pytest assertions & parametrize", "Reusable fixtures", "unittest.mock.patch for external APIs", "Testing edge cases cleanly"], "Write fast unit tests that isolate external HTTP calls using mocks.", "Every backend team expects engineers to write reliable automated tests.", "Mocking `requests.get` when testing third-party API integrations.", "Write a pytest suite with `@pytest.mark.parametrize` and `monkeypatch`/`mock.patch`.", "import pytest\n@pytest.mark.parametrize('x,expected', [(2,4), (3,9)])\ndef test_square(x, expected): assert x*x == expected", "What should you mock vs NOT mock in unit tests?", "Mock external network/email/payment boundaries; avoid mocking your own database ORM unless strictly unit-testing pure logic."),
        ("Intermediate Python", "Memory Model, Reference Counting & Garbage Collection", ["Reference counting (`sys.getrefcount`)", "Cyclic GC & weakref", "__slots__ memory optimization", "Mutable memory leaks in caches"], "Understand how CPython manages memory and how cyclic references or unbounded caches leak RAM.", "Asked in mid-level Python backend interviews.", "Preventing memory growth in long-running Gunicorn/Celery workers.", "Compare memory usage of a regular class vs `__slots__` across 10,000 instances.", "class Point:\n    __slots__ = ('x', 'y')\n    def __init__(self, x, y): self.x, self.y = x, y", "How does CPython reclaim an object when two objects reference each other in a cycle?", "Reference counting alone leaves cycles alive; Python's generational cyclic garbage collector detects and frees unreachable reference cycles."),
        ("Python Fundamentals", "Python Interview Sprint: Tricky Output & Core Concepts", ["Mutable default args", "Shallow vs deep copy", "is vs ==", "Late-binding closures in loops"], "Practice explaining classic Python interview output questions accurately without guessing.", "Builds confidence for live screening rounds.", "Writing bug-free closures and equality checks in production code.", "Solve 5 tricky Python snippet questions and write down why each behaves as it does.", "funcs = [lambda i=i: i for i in range(3)]\nprint([f() for f in funcs])  # [0, 1, 2]", "Why does `[lambda: i for i in range(3)]` return `[2, 2, 2]`?", "Closures capture the variable `i` by reference, not value; binding `i=i` as a default arg captures each iteration's value."),
        ("Backend-Oriented Python", "Resilient API Client Lab: Retries, Timeouts & Logging", ["Exponential backoff", "Idempotency keys", "Structured logging on failures", "Parsing partial responses"], "Combine `requests`, exception handling, logging, and JSON parsing into a production-ready client.", "Tests practical backend engineering judgment.", "Integrating unreliable external webhooks or job boards.", "Build a `fetch_with_retry(url, retries=3)` function logging each attempt.", "import time, logging\n# Retry only transient 5xx/Timeout errors, never 400 Bad Request", "Why should you NOT blindly retry HTTP 400 or POST requests without idempotency?", "400 is a client error that won't succeed on retry, and retrying non-idempotent POSTs can create duplicate records."),
    ]

    total_days = (PREP_END_DATE - PREP_START_DATE).days + 1
    idx = 0
    while len(topics) < total_days:
        cat, title_base, subtopics, learn, imp, usage, task, code, q, a = labs[idx % len(labs)]
        cycle = (idx // len(labs)) + 1
        day_num = len(topics) + 1
        topics.append(
            {
                "slug": f"python-lab-day-{day_num}",
                "category": cat,
                "title": f"{title_base} (Lab {cycle})",
                "difficulty": "medium",
                "subtopics": subtopics,
                "what_to_learn": learn,
                "why_important": imp,
                "real_world_usage": usage,
                "practical_task": task,
                "interview_questions": [{"question": q, "answer": a}],
                "python_details": {"code_example": code},
            }
        )
        idx += 1
    return topics


def _extend_django_topics():
    """Extend 46 core Django/ORM/DRF/Deployment topics with Project Build Labs & Architecture Drills for Days 47-107."""
    topics = list(DJANGO_TOPICS)
    labs = [
        ("Project: Job Application Tracker", "Project Sprint: Auth, Custom User & JWT Flow", ["Custom User model", "Register/Login serializers", "JWT access + refresh", "Auth tests"], "Implement and test the authentication foundation of the Job Application Tracker DRF project.", "Hands-on project mastery proves real-world Django fluency in interviews.", "Every SaaS backend needs secure user onboarding and JWT auth.", "Build and test `/api/auth/register/` and `/api/auth/login/` in your Job Application Tracker project.", "What is the security benefit of keeping JWT access tokens short-lived?", "If an access token is leaked, the exposure window is limited, while refresh tokens can be rotated or revoked."),
        ("Project: Job Application Tracker", "Project Sprint: CRUD ViewSet, Filtering & Pagination", ["JobApplication ModelViewSet", "IsOwner permission", "django-filter & SearchFilter", "PageNumberPagination"], "Build the complete CRUD, filtering, searching, and pagination pipeline for tracking job applications.", "Covers 70% of practical DRF interview coding tasks.", "Powering list views with search and status filters.", "Implement `/api/applications/` with status filtering, company search, and pagination.", "Why must list endpoints filter `get_queryset()` by `request.user` in addition to `IsOwner`?", "Because DRF's `has_object_permission` is NOT invoked on list views."),
        ("Important ORM Concepts", "ORM Optimization Lab: Eliminating N+1 Queries & Slow Aggregations", ["select_related vs prefetch_related", "annotate + Count/Sum", "assertNumQueries regression test", "EXPLAIN ANALYZE on ORM SQL"], "Audit real DRF endpoints for hidden N+1 queries and optimize them down to 1-2 SQL queries.", "Interviewers frequently show a slow serializer and ask you to optimize it.", "Keeping dashboard and list endpoints fast under load.", "Inspect SQL query counts on an endpoint and reduce them using `select_related` and `annotate`.", "How do you print the raw SQL Django generates for a QuerySet?", "Inspect `str(qs.query)` or log `django.db.backends` / `django.db.connection.queries`."),
        ("Django REST Framework", "DRF Signals, Caching & Background Tasks Architecture", ["post_save signals (and pitfalls)", "Django cache framework (Redis)", "When to offload work to Celery", "transaction.on_commit safety"], "Know when to use caching and async task queues (Celery + Redis) vs synchronous Django views.", "Common system-design question for 2-year Django developers.", "Sending email reminders or generating exports asynchronously.", "Design a Redis cache + Celery async workflow for interview reminder emails.", "Why should heavy tasks like PDF generation or emails NOT run inline inside a DRF request?", "They block Gunicorn worker threads, causing slow responses and HTTP 504 timeouts under traffic."),
        ("Backend Deployment", "Production Readiness Lab: Docker, Gunicorn, Nginx & Monitoring", ["Multi-stage Dockerfile", "docker-compose with Postgres", "Nginx proxy_pass + static files", "Healthcheck & structured logs"], "Containerize and verify your Job Application Tracker DRF API with PostgreSQL, Gunicorn, and Nginx.", "Demonstrates end-to-end ownership from code to production.", "Deploying reliable Django microservices.", "Write and validate `Dockerfile`, `docker-compose.yml`, and `nginx.conf` for your project.", "How do Gunicorn and Nginx work together in production?", "Nginx faces the internet (TLS, static files, buffering) and proxies dynamic `/api/` requests over socket/HTTP to Gunicorn workers."),
        ("Django + DRF Mock Interview", "Django & DRF Mock Technical Interview Round", ["ORM internals & N+1", "DRF lifecycle & permissions", "Transactions & race conditions", "Deployment & debugging"], "Simulate a 45-minute Django backend interview answering architecture and debugging questions out loud.", "Turns passive knowledge into confident interview articulation.", "Preparing for service-based and product-based technical rounds.", "Answer 5 Django/DRF scenario questions without notes and log any gaps in Mistake Tracker.", "How do you prevent race conditions when two users update the same resource simultaneously?", "Use `transaction.atomic()` with `select_for_update()`, atomic `F()` expressions, or optimistic versioning."),
    ]

    total_days = (PREP_END_DATE - PREP_START_DATE).days + 1
    idx = 0
    while len(topics) < total_days:
        cat, title_base, subtopics, learn, imp, usage, task, q, a = labs[idx % len(labs)]
        cycle = (idx // len(labs)) + 1
        day_num = len(topics) + 1
        topics.append(
            {
                "slug": f"django-lab-day-{day_num}",
                "category": cat,
                "title": f"{title_base} (Session {cycle})",
                "difficulty": "medium",
                "subtopics": subtopics,
                "what_to_learn": learn,
                "why_important": imp,
                "real_world_usage": usage,
                "practical_task": task,
                "interview_questions": [{"question": q, "answer": a}],
                "orm_details": {},
            }
        )
        idx += 1
    return topics


def _extend_sql_topics():
    """Extend 15 core SQL/PostgreSQL topics with practical SQL query drills for Days 16-107."""
    topics = list(SQL_TOPICS)
    labs = [
        ("Joins & Relationships", "SQL Drill: Multi-Table Joins & Unmatched Records", ["LEFT JOIN IS NULL pattern", "Self-joins", "Aggregation over joins"], "Solve real interview join questions without dropping zero-count rows.", "Joins appear in virtually every SQL interview test.", "Reporting users with 0 applications or tasks pending.", "Write 3 join queries including finding topics with zero mistakes.", "SELECT t.title FROM topics t LEFT JOIN mistakes m ON m.topic_id = t.id WHERE m.id IS NULL;", "Why use `LEFT JOIN ... WHERE right.id IS NULL` instead of `NOT IN`?", "It handles NULLs safely and often optimizes cleanly to an anti-join."),
        ("Window Functions", "SQL Drill: Top-N Per Group & Running Metrics", ["DENSE_RANK() OVER (PARTITION BY ...)", "Running SUM/COUNT", "LAG() day-over-day delta"], "Practice window function interview classics until you can write them without hesitation.", "Separates strong backend SQL candidates from average ones.", "Top 3 companies per role, study streaks, and funnel conversion metrics.", "Write a CTE + `DENSE_RANK()` query finding the top 2 highest salaries per department.", "WITH r AS (SELECT *, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) rk FROM emp) SELECT * FROM r WHERE rk <= 2;", "Why do we wrap `DENSE_RANK()` in a CTE before filtering `WHERE rk <= 2`?", "SQL evaluates `WHERE` before window functions, so you cannot reference a window alias directly in the same `WHERE` clause."),
        ("PostgreSQL Performance & Internals", "PostgreSQL Tuning Lab: Indexes & EXPLAIN ANALYZE", ["Composite index ordering", "Index-friendly predicates", "Reading Buffers & Execution Time", "Partial indexes"], "Read `EXPLAIN (ANALYZE, BUFFERS)` output and turn slow Seq Scans into fast Index Scans.", "Shows real PostgreSQL production experience.", "Optimizing filtered job application queries in PostgreSQL.", "Benchmark a query before and after adding a composite index `(user_id, status)`.", "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM job_applications WHERE user_id = 1 AND status = 'Applied';", "Why does `WHERE LOWER(email) = 'a@b.com'` bypass a regular index on `email`?", "Transforming the indexed column with a function prevents B-Tree lookup unless you create a functional index on `LOWER(email)`."),
        ("Advanced Querying", "SQL Drill: CTEs, EXISTS & Conditional Aggregation", ["Chained CTEs", "COUNT(*) FILTER (WHERE ...)", "EXISTS vs JOIN deduplication"], "Write clean analytical SQL queries using CTEs and PostgreSQL's `FILTER (WHERE ...)` clause.", "Makes dashboard and reporting queries concise and fast.", "Building single-pass multi-metric SQL summaries.", "Write a single SQL query returning total, completed, and struggled counts per subject using `FILTER (WHERE ...)`.", "SELECT subject_id, COUNT(*) AS total, COUNT(*) FILTER (WHERE is_completed) AS done FROM task_completions GROUP BY subject_id;", "What is the advantage of `COUNT(*) FILTER (WHERE ...)` over `SUM(CASE WHEN ...)`?", "It is standard SQL supported cleanly by PostgreSQL, more readable, and explicitly expresses filtered aggregates."),
        ("PostgreSQL Performance & Internals", "Transactions, Locks & Concurrency Scenarios", ["Deadlock avoidance (consistent lock order)", "SELECT FOR UPDATE SKIP LOCKED", "Read Committed anomalies", "Constraint-backed concurrency"], "Understand how PostgreSQL prevents lost updates and deadlocks under concurrent API traffic.", "High-value interview topic for backend roles.", "Job queues (`SKIP LOCKED`) and atomic state updates.", "Trace a two-session update conflict and resolve it using `SELECT ... FOR UPDATE`.", "BEGIN; SELECT * FROM tasks WHERE status = 'pending' FOR UPDATE SKIP LOCKED LIMIT 1;", "How can two concurrent transactions cause a deadlock?", "Transaction A locks Row 1 then waits for Row 2, while Transaction B locks Row 2 then waits for Row 1. Always lock rows in a consistent order (e.g. ascending ID)."),
    ]

    total_days = (PREP_END_DATE - PREP_START_DATE).days + 1
    idx = 0
    while len(topics) < total_days:
        cat, title_base, subtopics, learn, imp, usage, task, sql_ex, q, a = labs[idx % len(labs)]
        cycle = (idx // len(labs)) + 1
        day_num = len(topics) + 1
        topics.append(
            {
                "slug": f"sql-lab-day-{day_num}",
                "category": cat,
                "title": f"{title_base} (Lab {cycle})",
                "difficulty": "medium",
                "subtopics": subtopics,
                "what_to_learn": learn,
                "why_important": imp,
                "real_world_usage": usage,
                "practical_task": task,
                "interview_questions": [{"question": q, "answer": a}],
                "sql_details": {"query_examples": sql_ex},
            }
        )
        idx += 1
    return topics


def build_complete_curriculum():
    """Return subjects, all topics, and all 107 daily plans with 4 tasks per day."""
    dsa_list = _extend_dsa_topics()
    py_list = _extend_python_topics()
    dj_list = _extend_django_topics()
    sql_list = _extend_sql_topics()

    total_days = (PREP_END_DATE - PREP_START_DATE).days + 1  # 107
    assert len(dsa_list) == total_days
    assert len(py_list) == total_days
    assert len(dj_list) == total_days
    assert len(sql_list) == total_days

    all_topics = {
        "dsa": dsa_list,
        "python": py_list,
        "django-drf": dj_list,
        "sql-postgresql": sql_list,
    }

    daily_plans = []
    week_num = 1
    for i in range(total_days):
        current_date = PREP_START_DATE + timedelta(days=i)
        day_number = i + 1
        is_sunday = current_date.weekday() == 6
        next_day = current_date + timedelta(days=1)
        is_month_end = next_day.month != current_date.month or current_date == PREP_END_DATE

        dsa_t = dsa_list[i]
        py_t = py_list[i]
        dj_t = dj_list[i]
        sql_t = sql_list[i]

        if is_sunday and is_month_end:
            day_title = f"Sunday Assessment & {current_date.strftime('%B')} Review: {dsa_t['category']} & {dj_t['category']}"
        elif is_sunday:
            day_title = f"Week {week_num} Sunday Review: {dsa_t['title'].split('(')[0].strip()}"
        elif is_month_end:
            day_title = f"{current_date.strftime('%B')} Wrap-Up: {dsa_t['category']} + {dj_t['category']}"
        else:
            day_title = f"{dsa_t['category']}: {dsa_t['title'].split(':')[0]} & {dj_t['category']}"

        daily_plans.append(
            {
                "date": current_date,
                "day_number": day_number,
                "title": day_title[:210],
                "week_number": week_num,
                "month_key": current_date.strftime("%Y-%m"),
                "month_label": current_date.strftime("%B %Y"),
                "is_sunday": is_sunday,
                "is_month_end": is_month_end,
                "tasks": [
                    ("dsa", 1, 60, dsa_t),
                    ("python", 2, 45, py_t),
                    ("django-drf", 3, 45, dj_t),
                    ("sql-postgresql", 4, 30, sql_t),
                ],
            }
        )
        if is_sunday:
            week_num += 1

    return SUBJECTS_META, all_topics, daily_plans
