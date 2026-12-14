# Job Preparation Tracker (Python / Django Backend Developer)

A full-stack interview preparation tracker built around a 107-day structured study plan (**December 15, 2026 – March 31, 2027**, 3 hours/day) for Python & Django Backend Developer roles (~2 YOE).

## Technology Stack

- **Backend:** Python, Django, Django REST Framework, SimpleJWT (JWT auth), SQLite (`db.sqlite3`), `django-cors-headers`, `drf-spectacular` (OpenAPI/Swagger)
- **Frontend:** React, Vite, JavaScript, Tailwind CSS, Recharts, Axios, Lucide Icons

## Folder Structure

```text
job-preparation-tracker/
  backend/      # Django + DRF + PostgreSQL API, curriculum seed & tests
  frontend/     # React + Vite + Tailwind CSS + Recharts SPA
  README.md
  .gitignore
```

## Daily Study Schedule (3 Hours / Day)

| Subject | Daily Allocation |
|---|---:|
| DSA (Arrays, Hashing, Two Pointers & drills) | 60 minutes |
| Python (Fundamentals, OOP, Intermediate, Backend) | 45 minutes |
| Django + DRF (Core, ORM + SQL equivalents, DRF, Deployment) | 45 minutes |
| SQL + PostgreSQL (Queries, Joins, CTEs, Window Functions, EXPLAIN) | 30 minutes |
| **Total** | **3 hours (180 mins)** |

## Prerequisites

- Python 3.11+
- Node.js 20+ and npm

## 1. Backend Setup & Execution (SQLite Default)

Django uses `backend/db.sqlite3` by default, so no separate database server setup is needed.

```bash
cd backend

# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Configure environment variables (optional; defaults to db.sqlite3)
cp .env.example .env

# Run database migrations
python manage.py migrate

# Seed the complete Dec 15, 2026 - Mar 31, 2027 curriculum (428 topics, 107 days)
# Add --with-demo-user to also create a demo account (username: demo, password: DemoUser123!)
python manage.py seed_data --with-demo-user

# Start the full-stack server (serves both Django API & built React frontend)
python manage.py runserver 0.0.0.0:8000
```

Open `http://localhost:8000` in your browser! API documentation (Swagger UI) is at `http://localhost:8000/api/docs/`. You can register a new account or sign in with the seeded demo account (`demo` / `DemoUser123!`).

## 2. Frontend Development / Rebuilding (Optional)

Django already serves the compiled React frontend from `frontend/dist/`. Only run these commands if you edit React source files and want to rebuild or run Vite separately:

```bash
cd frontend

# Install Node packages
npm install

# Rebuild static bundle served by Django on :8000
npm run build

# Or run Vite dev server separately on :5173
npm run dev
```

## 3. Running Automated Backend Tests

```bash
cd backend
python manage.py test --noinput
```

Or with pytest:

```bash
cd backend
pytest
```

## 4. Free Cloud Deployment (Render Blueprint)

This repository includes `render.yaml` and `build.sh` to deploy both the React frontend and Django backend together on Render's free tier with managed PostgreSQL:

1. Push your repo to GitHub.
2. Sign in to [Render](https://render.com) with GitHub -> **New +** -> **Blueprint**.
3. Select `job-preparation-tracker` — Render reads `render.yaml`, builds the React SPA (`npm run build`), installs Python deps, runs migrations & `seed_data`, and launches `gunicorn`.

## Key Features Implemented

- **JWT Auth & Profile:** Register, login, token refresh, Light/Dark mode preference persisted in PostgreSQL.
- **Database-Driven Dashboard:** Real completion minutes, overall & per-subject progress bars, study streak, pending tasks, revision counts, weekly completion %, and monthly Recharts visualization.
- **107-Day Study Calendar (Dec 15, 2026 – Mar 31, 2027):** Month navigation, subject/status filters, 4 daily study blocks, task editing, confidence/mastery rating, and per-task personal notes.
- **Deep Syllabus Content:**
  - Every DSA problem includes problem statement, examples, pattern name, how to identify, brute-force vs optimal, Python code, line-by-line explanation, dry run, complexity, and similar practice question.
  - Every ORM method (`filter`/`exclude`, `get` vs `filter`, `select_related`, `prefetch_related`, `annotate`/`aggregate`, `F`/`Q`, `update_or_create`, `bulk_create`, `transaction.atomic`, `save` vs `update`) includes what it does, why/when to use it, practical example, and SQL equivalent.
- **Automatic Spaced Revisions:** Completing a topic automatically schedules 5 revisions (Next day, +3 days, +7 days, +14 days, +30 days) without duplicates. Overdue revisions are shown separately, struggled topics/unresolved mistakes get priority boost, and revisions are never auto-completed.
- **Sunday Weekly & Monthly Assessments:** Live DB aggregation of completed/incomplete topics, mistakes, weak/strong areas, pending revisions, and saved scores/reflections.
- **Mistake Tracker:** Filterable by subject and unresolved status; enforces independent re-solve confirmation before marking resolved.
- **Practical DRF Project Checklist:** 12-step guide for building a Job Application Tracker in DRF, linked to corresponding Django study dates/topics.
- **Export & Reset:** Export full progress to CSV or JSON, or safely reset personal progress with explicit `RESET` confirmation.
