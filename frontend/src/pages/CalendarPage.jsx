import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  FolderGit2,
  StickyNote,
} from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import TaskDetailDrawer from "../components/TaskDetailDrawer";

const MONTHS = [
  { key: "2026-12", label: "December 2026" },
  { key: "2027-01", label: "January 2027" },
  { key: "2027-02", label: "February 2027" },
  { key: "2027-03", label: "March 2027" },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getMondayIndex(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (dt.getUTCDay() + 6) % 7; // Mon=0..Sun=6
}

function getDefaultPrepDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const iso = `${y}-${m}-${d}`;
  if (iso < "2026-12-15") return "2026-12-15";
  if (iso > "2027-03-31") return "2027-03-31";
  return iso;
}

export default function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDate = searchParams.get("date") || getDefaultPrepDate();
  const initialMonth = MONTHS.some((m) => m.key === initialDate.slice(0, 7))
    ? initialDate.slice(0, 7)
    : "2026-12";

  const [monthKey, setMonthKey] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [monthDays, setMonthDays] = useState([]);
  const [dayDetail, setDayDetail] = useState(null);
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [loadingDay, setLoadingDay] = useState(true);
  const [error, setError] = useState("");
  const [drawerTask, setDrawerTask] = useState(null);

  const loadMonth = async (mKey = monthKey, subj = subjectFilter, stat = statusFilter) => {
    setLoadingMonth(true);
    setError("");
    try {
      const params = { month: mKey };
      if (subj !== "all") params.subject = subj;
      if (stat !== "all") params.status = stat;
      const res = await apiClient.get("/calendar/", { params });
      setMonthDays(res.data.days || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load calendar."));
    } finally {
      setLoadingMonth(false);
    }
  };

  const loadDayDetail = async (dStr = selectedDate) => {
    setLoadingDay(true);
    try {
      const res = await apiClient.get(`/calendar/${dStr}/`);
      setDayDetail(res.data);
      if (drawerTask) {
        const refreshed = (res.data.tasks || []).find((t) => t.id === drawerTask.id);
        if (refreshed) setDrawerTask(refreshed);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load day plan."));
    } finally {
      setLoadingDay(false);
    }
  };

  useEffect(() => {
    loadMonth(monthKey, subjectFilter, statusFilter);
  }, [monthKey, subjectFilter, statusFilter]);

  useEffect(() => {
    loadDayDetail(selectedDate);
  }, [selectedDate]);

  const handleSelectDay = (dateStr) => {
    setSelectedDate(dateStr);
    setSearchParams({ date: dateStr });
  };

  const handleMonthStep = (delta) => {
    const idx = MONTHS.findIndex((m) => m.key === monthKey);
    const nextIdx = Math.max(0, Math.min(MONTHS.length - 1, idx + delta));
    const next = MONTHS[nextIdx];
    setMonthKey(next.key);
    const defaultDay = next.key === "2026-12" ? "2026-12-15" : `${next.key}-01`;
    handleSelectDay(defaultDay);
  };

  const handleToggleTask = async (task) => {
    try {
      await apiClient.post(`/tasks/${task.id}/toggle-completion/`, {
        is_completed: !task.is_completed,
        confidence_level: task.confidence_level || "understood",
      });
      await Promise.all([loadDayDetail(selectedDate), loadMonth(monthKey, subjectFilter, statusFilter)]);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const leadingBlanks = monthDays.length > 0 ? getMondayIndex(monthDays[0].date) : 0;
  const currentMonthIdx = MONTHS.findIndex((m) => m.key === monthKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Daily Study Calendar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            December 15, 2026 – March 31, 2027 (107 Days • 3 Hours/Day)
          </p>
        </div>

        {/* Filters & Month Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <option value="all">All Subjects</option>
            <option value="dsa">DSA (60m)</option>
            <option value="python">Python (45m)</option>
            <option value="django-drf">Django + DRF (45m)</option>
            <option value="sql-postgresql">SQL + PostgreSQL (30m)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="missed">Missed / Incomplete (Past)</option>
          </select>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => loadDayDetail(selectedDate)} />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Calendar Grid */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              disabled={currentMonthIdx <= 0}
              onClick={() => handleMonthStep(-1)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              {MONTHS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setMonthKey(m.key);
                    handleSelectDay(m.key === "2026-12" ? "2026-12-15" : `${m.key}-01`);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    monthKey === m.key
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {m.label.split(" ")[0].slice(0, 3)}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={currentMonthIdx >= MONTHS.length - 1}
              onClick={() => handleMonthStep(1)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="text-center text-sm font-bold text-slate-900 dark:text-white mb-3">
            {MONTHS[currentMonthIdx]?.label}
          </div>

          {loadingMonth ? (
            <LoadingSpinner label="Loading calendar grid..." />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 mb-2">
                {WEEKDAYS.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: leadingBlanks }).map((_, i) => (
                  <div key={`blank-${i}`} className="h-16 rounded-lg bg-slate-50/50 dark:bg-slate-950/30" />
                ))}
                {monthDays.map((day) => {
                  const dayNum = Number(day.date.split("-")[2]);
                  const isSelected = day.date === selectedDate;
                  const allDone = day.day_status === "completed";
                  const isMissed = day.day_status === "missed";
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => handleSelectDay(day.date)}
                      className={`h-16 p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/70 dark:bg-indigo-950/40"
                          : allDone
                          ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20"
                          : isMissed
                          ? "border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30"
                          : day.is_today
                          ? "border-indigo-400 dark:border-indigo-700 bg-indigo-50/30 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {dayNum}
                        </span>
                        <div className="flex items-center gap-1">
                          {isMissed && (
                            <span
                              title={`${day.missed_count} missed task(s)`}
                              className="text-[9px] font-bold px-1 rounded bg-rose-600 text-white"
                            >
                              !
                            </span>
                          )}
                          {day.is_sunday && (
                            <span className="text-[9px] font-bold px-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                              REV
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {day.is_today ? "Today" : `D${day.day_number}`}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            isMissed
                              ? "text-rose-700 dark:text-rose-300"
                              : "text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {day.completed_count}/{day.total_count}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Selected Day Study Plan */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          {loadingDay || !dayDetail ? (
            <LoadingSpinner label="Loading day's 4 study sections..." />
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    <span>Day {dayDetail.day_number} of 107</span>
                    <span>•</span>
                    <span>{dayDetail.date}</span>
                    {dayDetail.is_sunday && (
                      <Link
                        to="/assessments"
                        className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 hover:underline"
                      >
                        Sunday Assessment Day →
                      </Link>
                    )}
                    {dayDetail.is_month_end && (
                      <Link
                        to="/assessments"
                        className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200 hover:underline"
                      >
                        Month-End Review →
                      </Link>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1">
                    {dayDetail.title}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {dayDetail.completed_minutes} / {dayDetail.total_minutes} mins
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Daily study target</div>
                </div>
              </div>

              {dayDetail.is_missed_day && (
                <div className="rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span>
                    <strong>Missed / Incomplete Day:</strong> {dayDetail.incomplete_count} task
                    {dayDetail.incomplete_count > 1 ? "s" : ""} from {dayDetail.date} still incomplete. Check them off below once completed.
                  </span>
                </div>
              )}

              {dayDetail.linked_project_tasks && dayDetail.linked_project_tasks.length > 0 && (
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    <FolderGit2 className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>Connected Project Milestone:</strong>{" "}
                      {dayDetail.linked_project_tasks[0].title}
                    </span>
                  </div>
                  <Link
                    to="/project"
                    className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline shrink-0"
                  >
                    Open Project →
                  </Link>
                </div>
              )}

              {/* 4 Daily Study Sections */}
              <div className="space-y-4">
                {dayDetail.tasks
                  .filter((t) => {
                    if (subjectFilter !== "all" && t.subject.slug !== subjectFilter) return false;
                    if (statusFilter === "completed" && !t.is_completed) return false;
                    if (statusFilter === "pending" && t.is_completed) return false;
                    if (statusFilter === "missed" && !t.is_missed) return false;
                    return true;
                  })
                  .map((task) => (
                    <div
                      key={task.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        task.is_completed
                          ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/10"
                          : task.is_missed
                          ? "border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/10"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task)}
                            className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                            aria-label={`Mark ${task.title} complete`}
                          >
                            {task.is_completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                                style={{ backgroundColor: task.subject.color }}
                              >
                                {task.subject.name} • {task.duration_minutes}m
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                {task.topic.category}
                              </span>
                              {task.is_missed && (
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                  Incomplete (Missed)
                                </span>
                              )}
                              {task.confidence_level === "struggled" && (
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                  Struggled (High Priority)
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                              {task.title}
                            </h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDrawerTask(task)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 shrink-0"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Learn &amp; Practice
                        </button>
                      </div>

                      <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 pl-8">
                        {task.what_to_learn}
                      </p>

                      {task.subtopics && task.subtopics.length > 0 && (
                        <div className="mt-2.5 pl-8 flex flex-wrap gap-1.5">
                          {task.subtopics.slice(0, 4).map((sub, i) => (
                            <span
                              key={i}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              {sub}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 pl-8 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="line-clamp-1">
                          <strong>Task:</strong> {task.practical_task}
                        </span>
                        {task.notes && task.notes.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium shrink-0">
                            <StickyNote className="w-3.5 h-3.5" />
                            {task.notes.length} note{task.notes.length > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <TaskDetailDrawer
        task={drawerTask}
        isOpen={Boolean(drawerTask)}
        onClose={() => setDrawerTask(null)}
        onTaskUpdated={async () => {
          await Promise.all([
            loadDayDetail(selectedDate),
            loadMonth(monthKey, subjectFilter, statusFilter),
          ]);
        }}
      />
    </div>
  );
}
