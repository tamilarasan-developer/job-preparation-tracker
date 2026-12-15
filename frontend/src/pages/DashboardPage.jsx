import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  RefreshCw,
  Target,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/dashboard/");
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load dashboard."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickToggle = async (task) => {
    setTogglingId(task.id);
    try {
      await apiClient.post(`/tasks/${task.id}/toggle-completion/`, {
        is_completed: !task.is_completed,
      });
      await loadDashboard();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading preparation dashboard..." />;
  if (error && !data) return <ErrorBanner message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const targetHours = (data.daily_target_minutes / 60).toFixed(1).replace(/\.0$/, "");
  const completedHours = (data.today_completed_minutes / 60).toFixed(1).replace(/\.0$/, "");
  const todayPct = data.daily_target_minutes
    ? Math.min(100, Math.round((data.today_completed_minutes / data.daily_target_minutes) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-3.5 h-3.5" />
            <span>Today: {data.today_date}</span>
            <span>•</span>
            <span>{data.status_label}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Backend Interview Preparation Dashboard
          </h1>
        </div>
        <Link
          to={`/calendar?date=${data.active_plan_date}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs self-start"
        >
          <span>Open Study Plan ({data.active_plan_date})</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Missed / Incomplete Past Tasks Alert */}
      {data.missed_past_tasks_count > 0 && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/40 p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5 text-rose-800 dark:text-rose-200">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
              <div className="text-xs sm:text-sm">
                <strong>Missed Tasks Alert:</strong>{" "}
                {data.missed_yesterday_count > 0 ? (
                  <span>
                    You missed <strong>{data.missed_yesterday_count}</strong> task
                    {data.missed_yesterday_count > 1 ? "s" : ""} yesterday
                    {data.missed_past_tasks_count > data.missed_yesterday_count
                      ? ` (${data.missed_past_tasks_count} incomplete across ${data.missed_past_days.length} past days).`
                      : "."}
                  </span>
                ) : (
                  <span>
                    You have <strong>{data.missed_past_tasks_count}</strong> incomplete task
                    {data.missed_past_tasks_count > 1 ? "s" : ""} across{" "}
                    {data.missed_past_days.length} past day
                    {data.missed_past_days.length > 1 ? "s" : ""}.
                  </span>
                )}
              </div>
            </div>
            <Link
              to={`/calendar?date=${data.missed_past_days[0]?.date || data.active_plan_date}`}
              className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline shrink-0"
            >
              Catch Up Now →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 pl-7">
            {data.missed_past_days.slice(0, 6).map((d) => (
              <Link
                key={d.date}
                to={`/calendar?date=${d.date}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300 hover:border-rose-400"
              >
                <span>Day {d.day_number} ({d.date})</span>
                <span className="px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-900/70 font-bold">
                  {d.missed_count} missed
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
            <span>Today&apos;s Study Time</span>
            <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {data.today_completed_minutes}m
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              / {data.daily_target_minutes}m ({targetHours} hrs target • {completedHours}h done)
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${todayPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
            <span>Overall Progress</span>
            <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {data.overall_progress_pct}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              ({data.completed_tasks} / {data.total_tasks} tasks)
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all"
              style={{ width: `${data.overall_progress_pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
            <span>Current Study Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {data.current_streak} {data.current_streak === 1 ? "day" : "days"}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Week completion: {data.weekly_completion_pct}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all"
              style={{ width: `${data.weekly_completion_pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
            <span>Pending &amp; Revisions</span>
            <RefreshCw className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <div>
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {data.pending_tasks_today}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">pending today</span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <div>
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {data.overdue_revisions_count + data.due_today_revisions_count + data.upcoming_revisions_count}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">revisions</span>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
            {data.overdue_revisions_count > 0 && (
              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 font-medium">
                {data.overdue_revisions_count} overdue
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {data.pending_tasks_to_date} pending to date
            </span>
          </div>
        </div>
      </div>

      {/* Subject-wise Progress Bars */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Subject-Wise Preparation Progress
          </h2>
          <Link
            to="/syllabus"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Explore Syllabus →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.subject_progress.map((subj) => (
            <div
              key={subj.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {subj.name}
                </span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {subj.percentage}%
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">
                {subj.completed_tasks} / {subj.total_tasks} sessions • {subj.daily_minutes}m/day
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${subj.percentage}%`, backgroundColor: subj.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Middle Grid: Today's Tasks + Monthly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Study Checklist */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Study Session ({data.active_plan_date})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {data.today_tasks_completed} of {data.today_tasks_total} tasks completed • 180 mins total
              </p>
            </div>
            <Link
              to={`/calendar?date=${data.active_plan_date}`}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Full Details
            </Link>
          </div>

          <div className="space-y-2.5 flex-1">
            {data.today_tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    disabled={togglingId === task.id}
                    onClick={() => handleQuickToggle(task)}
                    className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shrink-0"
                    aria-label={`Toggle ${task.title}`}
                  >
                    {task.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: task.subject_color }}
                      >
                        {task.subject_name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {task.duration_minutes}m
                      </span>
                    </div>
                    <Link
                      to={`/calendar?date=${data.active_plan_date}`}
                      className={`block text-sm font-medium mt-1 truncate ${
                        task.is_completed
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-800 dark:text-slate-100"
                      }`}
                    >
                      {task.title}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Progress Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Progress Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completion percentage across Dec 2026 – Mar 2027
              </p>
            </div>
            <Link
              to="/assessments"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Assessments →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_progress_chart} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                <Tooltip
                  formatter={(value, _name, props) => [
                    `${value}% (${props.payload.completed}/${props.payload.total} tasks)`,
                    "Completion",
                  ]}
                />
                <Bar dataKey="percentage" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Revisions & Priority Alerts */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Upcoming &amp; Overdue Revisions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically scheduled at 1, 3, 7, 14, and 30 days after completing a topic.
              {data.unresolved_mistakes_count > 0 && (
                <span className="ml-2 text-rose-600 dark:text-rose-400 font-medium">
                  • {data.unresolved_mistakes_count} unresolved mistake(s) flagged
                </span>
              )}
            </p>
          </div>
          <Link
            to="/revisions"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Open Revision Queue →
          </Link>
        </div>

        {data.upcoming_revisions_preview.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            No revisions scheduled yet. Complete your first study task to trigger automatic spaced revisions!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.upcoming_revisions_preview.map((rev) => (
              <Link
                key={rev.id}
                to="/revisions"
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                    style={{ backgroundColor: rev.subject_color }}
                  >
                    {rev.subject_name}
                  </span>
                  {rev.is_overdue ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                      Overdue
                    </span>
                  ) : rev.is_due_today ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                      Due Today
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {rev.scheduled_date}
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                  {rev.topic_title}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Revision #{rev.revision_number}</span>
                  {rev.priority_boost && (
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                      <AlertCircle className="w-3 h-3" /> Priority
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
