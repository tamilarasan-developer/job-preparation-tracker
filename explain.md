# PrepTrack – Complete Website User Guide & Page Explanations

**PrepTrack** is a full-stack Job Preparation Tracker built for **Python & Django Backend Developer** interview preparation (~2 years experience level), covering **107 days** from **December 15, 2026 to March 31, 2027** at **3 hours per day**:

| Subject | Daily Time | Focus |
|---|---:|---|
| **DSA** | 60 minutes | 102 curated problems across Phases 1, 2, and 3 + 5 review/mock days |
| **Python** | 45 minutes | Fundamentals, OOP, Intermediate internals, Backend Python |
| **Django + DRF** | 45 minutes | Django Core, 10 ORM methods (with SQL equivalents), DRF, Deployment |
| **SQL + PostgreSQL** | 30 minutes | Queries, Joins, CTEs, Window Functions, Indexes, EXPLAIN ANALYZE |
| **Total** | **3 hours / day** | **180 minutes/day** |

All your completions, notes, mistakes, revision schedules, assessments, and project progress are saved in `backend/db.sqlite3`.

---

## How to Run and Open the Website

```bash
cd /home/tamilarasans/Desktop/learning_calender/job-preparation-tracker/backend
source /home/tamilarasans/Desktop/learning_calender/.venv/bin/activate
python manage.py runserver 0.0.0.0:8000
```

Open **`http://localhost:8000/`** in your browser.
- **Demo account:** username `demo`, password `DemoUser123!` (or click **Use seeded demo account** on `/login`).
- Or click **Create account** to register your own personal account.

---

## Page-by-Page User Guide

### 1. Login & Register (`/login` and `/register`)
- **Purpose:** Keeps your study progress, notes, mistakes, and assessment scores separated per user account using JWT authentication.
- **How to use:**
  - Sign in with your username/email and password, or register a new account with your target role and experience years.
  - Registering automatically creates your 15 Sunday assessments, 4 monthly audits, and 12-step DRF project checklist.

---

### 2. Dashboard (`/`)
- **Purpose:** Your daily command center. Shows real-time numbers calculated directly from the database (nothing hardcoded) so you immediately know where you stand today.
- **What you see:**
  - **Today's Date & Preparation Day:** Shows current date and which day out of 107 you are on.
  - **Today's Study Time:** Minutes completed today vs your 180-minute (3-hour) daily target.
  - **Overall Progress:** Total completed tasks out of all 428 scheduled sessions (107 days × 4 subjects).
  - **Current Study Streak & Weekly Completion %:** Consecutive days with completed study tasks and this week's completion rate.
  - **Pending & Revisions Summary:** Tasks pending today, total pending up to today, and overdue/due-today revision counts.
  - **Subject-Wise Progress Bars:** Individual completion % for DSA, Python, Django + DRF, and SQL + PostgreSQL.
  - **Today's Study Checklist:** Quick checkboxes for today's 4 tasks so you can check them off directly or click through to the full day plan.
  - **Monthly Progress Chart:** Bar chart comparing completion across December 2026, January 2027, February 2027, and March 2027.
  - **Upcoming & Overdue Revisions Preview:** Top revision cards due next, with priority alerts for struggled topics.

---

### 3. Daily Calendar (`/calendar`)
- **Purpose:** Your day-by-day study planner covering every single date from **December 15, 2026 to March 31, 2027**.
- **How to use:**
  - Switch between **Dec, Jan, Feb, Mar** on the calendar grid and click any date.
  - Filter tasks by **Subject** or **Completion Status** (`Completed` / `Pending`).
  - Each day shows **4 structured study blocks** (DSA 60m, Python 45m, Django + DRF 45m, SQL + PostgreSQL 30m).
  - Click **Learn & Practice** on any task to open the full learning drawer:
    - Subtopics checklist, **What to Learn**, **Why It Is Important**, **Where Used in Real Projects**, and **Practical Coding Task**.
    - **DSA tasks** include all 11 walkthrough sections: Problem Statement, Examples, Pattern Name, How to Identify, Brute Force, Optimal Approach, Python Code, Line-by-Line Explanation, Dry Run, Complexity, and Similar Practice Question.
    - **ORM tasks** include: What it does, Why used, When to use, Practical example, and SQL equivalent.
    - **Interview Questions** with expandable answers.
    - **Mastery Level selector** (`Understood`, `Needs Practice`, `Struggled (Priority)`): marking a topic as `Struggled` automatically prioritizes it in your Revision Queue.
    - **Completion Checkbox:** Marks the task complete in the database and automatically schedules 5 spaced revisions.
    - **Edit Task:** Lets you customize task title, duration, subtopics, or coding task.
    - **Personal Notes:** Save or delete notes directly on that task.

---

### 4. Syllabus & Search (`/syllabus`)
- **Purpose:** Quickly search or browse all **428 topics** across DSA, Python, Django + DRF, and SQL + PostgreSQL without needing to hunt day-by-day in the calendar.
- **How to use:**
  - Click any **Subject card** at the top (All Subjects, DSA, Python, Django + DRF, SQL + PostgreSQL) to view that track's progress and filter topics.
  - Use the **Search box** (e.g., `Two Sum`, `select_related`, `Sliding Window`, `decorators`, `DENSE_RANK`), **Category dropdown** (e.g., `Arrays`, `Dynamic Programming`, `Important ORM Concepts`), or **Status filter** (`Completed`, `Pending`, `Struggled`).
  - Click **View Details** on any topic to study its full explanation, code, and interview Q&A, or click its **Scheduled Date** link to jump straight to that day in the Calendar.

---

### 5. Revisions (`/revisions`)
- **Purpose:** Ensures you never forget previously studied topics using automatic spaced repetition, while giving extra priority to topics you struggled with.
- **How automatic scheduling works:**
  - Whenever you mark a study task complete, the backend automatically schedules **5 revision tasks** (without duplicates):
    1. **1st revision:** Next day (1 day after completion)
    2. **2nd revision:** After 3 days
    3. **3rd revision:** After 7 days
    4. **4th revision:** After 14 days
    5. **5th revision:** After 30 days
- **How to use:**
  - Tabs separate **Overdue**, **Due Today**, **Upcoming**, and **Completed** revisions so missed revisions stand out clearly.
  - Each card shows the topic's **Pattern** (`Two Pointers`, `Sliding Window`, `HashMap`, etc.) and a **Revision Pattern Method** tailored to each round:
    - **Round 1 (Next Day — Active Recall):** Explain out loud without notes and rewrite code/query from a blank editor.
    - **Round 2 (After 3 Days — Pattern & Edge Cases):** Identify why the pattern fits and dry-run edge cases (empty, duplicates, negatives/NULLs).
    - **Round 3 (After 7 Days — Timed Practice + Variant):** Solve in under 15 minutes and complete 1 similar practice problem.
    - **Round 4 (After 14 Days — Interview Explanation):** Verbalize brute-force vs optimal, Time/Space complexity, or ORM SQL equivalent.
    - **Round 5 (After 30 Days — Long-Term Mastery Check):** Confirm instant pattern recognition before marking complete.
  - Topics marked as `Struggled` or linked to an unresolved mistake automatically appear with a **High Priority** badge at the top.
  - Follow the 4 practical steps on each card, add optional notes, and manually click **Mark Revision Complete** (revisions are never auto-completed).

---

### 6. Assessments (`/assessments`)
- **Purpose:** Tracks your weekly Sunday checkpoints and end-of-month readiness reviews using real data from your completed tasks and mistakes.
- **Two modes:**
  - **Sunday Weekly (15 Sundays):** Automatically lists topics completed vs not completed that week, gives curated DSA practice prompts and Python/Django/SQL interview questions from that week's material, shows unresolved mistakes, lets you enter per-subject scores (0–100, auto-calculating overall %), write next week's focus, and mark the Sunday assessment complete.
  - **Monthly (Dec 2026 – Mar 2027):** Shows overall completion %, subject-wise progress bars, **Weak Topics** (struggled or unresolved mistakes), **Strong Topics**, **Pending Revisions**, a table of your Weekly Assessment scores in that month, and fields to save your monthly reflection, action plan, and 1–10 readiness rating.

---

### 7. Mistake Tracker (`/mistakes`)
- **Purpose:** Keeps a dedicated error log so you fix recurring coding, SQL, or Django mistakes instead of repeating them in interviews.
- **How to use:**
  - Click **Record Mistake** to log: Subject, optional Linked Topic (linking a topic boosts its revision priority), Date, Question/Topic, What Pattern You Missed, Your Incorrect Approach, Correct Approach, and Why the Mistake Happened.
  - Filter by **Subject** or check **Show Unresolved Mistakes Only**.
  - **Strict Resolution Rule:** You can only change a mistake's status to **Resolved** after checking *"I solved this again independently without looking at notes"*.

---

### 8. DRF Project (`/project`)
- **Purpose:** A step-by-step build roadmap for your **portfolio/resume backend project** — building a **Job Application Tracker API** using Django REST Framework.
- **Why this is separate from PrepTrack:** PrepTrack manages your study schedule; the **DRF Project** page guides you in building a separate production-ready backend repository to showcase in interviews.
- **How to use:**
  - Follow the **12 milestones** across 7 phases (Setup & Models, JWT Auth, CRUD & Validation, Filtering/Pagination, Error Handling & Throttling, OpenAPI Docs & Tests, Docker & Production Settings).
  - Each step shows clear **Acceptance Criteria** and a **Study Day link** connecting it to the exact day you learn that Django/DRF concept.
  - Check off milestones as you build them and save implementation notes or GitHub commit links.

---

### 9. Personal Notes (`/notes`)
- **Purpose:** A central searchable notebook containing all notes you created inside Daily Calendar tasks plus any standalone cheat-sheets you add.
- **How to use:**
  - Create new notes tagged to a subject (e.g., DSA formulas, Django ORM cheat-sheet, SQL window function syntax).
  - Search notes by keyword, filter by subject, and edit or delete any note anytime.

---

### 10. Export & Settings (`/settings`)
- **Purpose:** Lets you update your profile, switch themes, back up your progress, or start fresh.
- **Features:**
  - **Preparation Profile:** Update Target Role, Experience (Years), and Target Companies.
  - **Appearance:** Toggle between **Light Mode** and **Dark Mode** (saved to your user record).
  - **Export Progress:** Download a full snapshot of your completions, revisions, mistakes, notes, assessments, and project progress as **JSON** or **CSV**.
  - **Reset Personal Progress:** Safely clears your personal completions, revisions, mistakes, notes, and assessment scores (requires typing `RESET` to confirm) while keeping the 107-day curriculum intact.

---

## Recommended Daily Workflow (3 Hours/Day)

1. **Start on Dashboard (`/`):** Check today's prep day, pending tasks, and whether any **Overdue / Due Today Revisions** are waiting.
2. **Clear Due Revisions (`/revisions`):** Spend 15–20 minutes revising due cards (especially **High Priority** struggled topics) before new topics.
3. **Complete Today's 4 Sections (`/calendar`):** Study DSA (60m) → Python (45m) → Django + DRF (45m) → SQL + PostgreSQL (30m). Check off each task, rate mastery (`Understood` / `Needs Practice` / `Struggled`), and save short personal notes.
4. **Log Any Stuck Problems (`/mistakes`):** If you missed a pattern or failed to solve something cleanly, log it in Mistake Tracker immediately.
5. **Build Portfolio Project (`/project`):** Whenever a Django study day links to a DRF Project milestone, implement that step in your Job Application Tracker repo.
6. **Sunday & Month-End (`/assessments`):** Every Sunday, review completed/incomplete topics, answer the Sunday questions, review mistakes, and set next week's focus.
