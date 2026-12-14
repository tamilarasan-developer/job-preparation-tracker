import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Info,
  RefreshCw,
} from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

export default function RevisionsPage() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("overdue");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notesDraft, setNotesDraft] = useState({});

  const loadRevisions = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (subjectFilter !== "all") params.subject = subjectFilter;
      const res = await apiClient.get("/revisions/", { params });
      setData(res.data);
      // Default to due_today if no overdue revisions exist on initial load
      if (res.data.counts.overdue === 0 && res.data.counts.due_today > 0 && activeTab === "overdue") {
        setActiveTab("due_today");
      } else if (
        res.data.counts.overdue === 0 &&
        res.data.counts.due_today === 0 &&
        res.data.counts.upcoming > 0 &&
        activeTab === "overdue"
      ) {
        setActiveTab("upcoming");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load revisions."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRevisions();
  }, [subjectFilter]);

  const handleToggleComplete = async (rev) => {
    try {
      const noteValue =
        notesDraft[rev.id] !== undefined ? notesDraft[rev.id] : rev.notes || "";
      await apiClient.post(`/revisions/${rev.id}/complete/`, {
        is_completed: !rev.is_completed,
        notes: noteValue,
      });
      await loadRevisions();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading automatic revision schedule..." />;
  if (error && !data) return <ErrorBanner message={error} onRetry={loadRevisions} />;
  if (!data) return null;

  const tabs = [
    { id: "overdue", label: "Overdue", count: data.counts.overdue, accent: "rose" },
    { id: "due_today", label: "Due Today", count: data.counts.due_today, accent: "amber" },
    { id: "upcoming", label: "Upcoming", count: data.counts.upcoming, accent: "indigo" },
    { id: "completed", label: "Completed", count: data.counts.completed, accent: "emerald" },
  ];

  const activeList = data[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Spaced Revision Queue
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Reference Date: {data.reference_date} • Struggled topics automatically receive priority placement.
          </p>
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium self-start"
        >
          <option value="all">All Subjects</option>
          <option value="dsa">DSA</option>
          <option value="python">Python</option>
          <option value="django-drf">Django + DRF</option>
          <option value="sql-postgresql">SQL + PostgreSQL</option>
        </select>
      </div>

      {/* Clear Schedule Explanation */}
      <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white">
            How Automatic Revision Scheduling Works
          </p>
          <p>
            Every time you complete a study topic, 5 revision sessions are automatically scheduled:{" "}
            <strong>1st revision the next day</strong>, <strong>2nd after 3 days</strong>,{" "}
            <strong>3rd after 7 days</strong>, <strong>4th after 14 days</strong>, and{" "}
            <strong>5th after 30 days</strong>. Revisions are never auto-completed—check them off only after completing the 4 practical steps below.
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadRevisions} />}

      {/* Separate Overdue / Due Today / Upcoming / Completed Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                isActive
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs ${
                  tab.id === "overdue" && tab.count > 0
                    ? "bg-rose-600 text-white"
                    : isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Revision Cards */}
      {activeList.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <RefreshCw className="w-7 h-7 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No {activeTab.replace("_", " ")} revisions
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Complete study tasks in the Daily Calendar to populate your spaced revision schedule.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((rev) => (
            <div
              key={rev.id}
              className={`bg-white dark:bg-slate-900 rounded-xl border p-5 space-y-4 ${
                activeTab === "overdue"
                  ? "border-rose-300 dark:border-rose-900"
                  : rev.priority_boost
                  ? "border-amber-300 dark:border-amber-900"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: rev.subject_color }}
                    >
                      {rev.subject_name}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      Revision {rev.revision_number} of 5 • {rev.interval_label}
                    </span>
                    {rev.pattern_name && (
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                        Pattern: {rev.pattern_name}
                      </span>
                    )}
                    {rev.priority_boost && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        <AlertCircle className="w-3.5 h-3.5" /> High Priority (Struggled / Mistake)
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {rev.topic_title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      <strong>Original Completion:</strong> {rev.original_completion_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5" />
                      <strong>Revision Date:</strong> {rev.scheduled_date}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to="/mistakes"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    Log Mistake
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(rev)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                      rev.is_completed
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    {rev.is_completed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4" /> Mark Revision Complete
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 4 Practical Revision Instructions & Pattern Method */}
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 p-3.5 space-y-2.5">
                {rev.revision_method && (
                  <div className="text-xs sm:text-sm text-indigo-800 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/60 rounded-md px-3 py-2">
                    <strong>Revision Pattern Method:</strong> {rev.revision_method}
                  </div>
                )}
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  What to Do During This Revision
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4">
                  {rev.revision_instructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                {rev.practical_task && (
                  <p className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400">
                    <strong>Practice Target:</strong> {rev.practical_task}
                  </p>
                )}
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Optional revision notes (e.g. solved in 12 mins without notes)..."
                  value={notesDraft[rev.id] !== undefined ? notesDraft[rev.id] : rev.notes || ""}
                  onChange={(e) => setNotesDraft({ ...notesDraft, [rev.id]: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
