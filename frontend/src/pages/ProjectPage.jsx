import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CheckCircle2, Circle, FolderGit2, Save } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

export default function ProjectPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notesDraft, setNotesDraft] = useState({});
  const [savingId, setSavingId] = useState(null);

  const loadProject = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiClient.get("/project-tasks/");
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load project checklist."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, []);

  const handleToggle = async (task) => {
    setSavingId(task.id);
    try {
      await apiClient.patch(`/project-tasks/${task.id}/`, {
        is_completed: !task.is_completed,
      });
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (task) => {
    setSavingId(task.id);
    try {
      await apiClient.patch(`/project-tasks/${task.id}/`, {
        notes: notesDraft[task.id] ?? task.notes,
      });
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading DRF project checklist..." />;
  if (error && !data) return <ErrorBanner message={error} onRetry={loadProject} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {data.project_name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Build a production-grade Job Application Tracker API using Django, DRF, JWT, PostgreSQL, OpenAPI docs, tests, and Docker.
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {data.progress_pct}%
            </div>
            <div className="text-xs text-slate-500">
              {data.completed_steps} / {data.total_steps} milestones
            </div>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-amber-500 rounded-full transition-all"
            style={{ width: `${data.progress_pct}%` }}
          />
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadProject} />}

      <div className="space-y-4">
        {data.tasks.map((task) => {
          const currentNote =
            notesDraft[task.id] !== undefined ? notesDraft[task.id] : task.notes || "";
          return (
            <div
              key={task.id}
              className={`bg-white dark:bg-slate-900 rounded-xl border p-5 space-y-3 ${
                task.is_completed
                  ? "border-emerald-200 dark:border-emerald-900/60"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={savingId === task.id}
                    onClick={() => handleToggle(task)}
                    className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0"
                    aria-label={`Toggle milestone ${task.title}`}
                  >
                    {task.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Step {task.order} • {task.phase}
                      </span>
                      {task.linked_study_date && (
                        <Link
                          to={`/calendar?date=${task.linked_study_date}`}
                          className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:underline"
                        >
                          <Calendar className="w-3 h-3" />
                          Study Day: {task.linked_study_date}
                          {task.linked_topic_title ? ` (${task.linked_topic_title})` : ""}
                        </Link>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {task.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {task.description}
                    </p>
                  </div>
                </div>
              </div>

              {task.acceptance_criteria && task.acceptance_criteria.length > 0 && (
                <div className="pl-8">
                  <div className="text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                    Acceptance Criteria
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {task.acceptance_criteria.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-emerald-600 font-bold">✓</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pl-8 pt-2 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Implementation notes, GitHub commit link, or blocker..."
                  value={currentNote}
                  onChange={(e) => setNotesDraft({ ...notesDraft, [task.id]: e.target.value })}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm"
                />
                <button
                  type="button"
                  disabled={savingId === task.id}
                  onClick={() => handleSaveNotes(task)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Note
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
