import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

const EMPTY_FORM = {
  subject: "",
  topic: "",
  question_or_topic: "",
  incorrect_approach: "",
  correct_approach: "",
  why_mistake_happened: "",
  missed_pattern: "",
  date: "2026-12-15",
};

export default function MistakesPage() {
  const [mistakes, setMistakes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [unresolvedOnly, setUnresolvedOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (subjectFilter !== "all") params.subject = subjectFilter;
      if (unresolvedOnly) params.unresolved_only = "true";

      const [mRes, sRes, tRes] = await Promise.all([
        apiClient.get("/mistakes/", { params }),
        apiClient.get("/syllabus/subjects/"),
        apiClient.get("/syllabus/topics/"),
      ]);
      setMistakes(mRes.data.results || mRes.data || []);
      const subjs = sRes.data.subjects || [];
      setSubjects(subjs);
      setTopics(tRes.data.topics || []);
      if (!form.subject && subjs.length > 0) {
        setForm((prev) => ({ ...prev, subject: subjs[0].id }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load mistakes."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [subjectFilter, unresolvedOnly]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await apiClient.post("/mistakes/", {
        ...form,
        subject: Number(form.subject),
        topic: form.topic ? Number(form.topic) : null,
      });
      setForm({ ...EMPTY_FORM, subject: subjects[0]?.id || "" });
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleIndependent = async (m) => {
    try {
      const nextIndep = !m.solved_independently;
      const nextStatus =
        !nextIndep && m.reattempt_status === "resolved" ? "reattempted" : m.reattempt_status;
      await apiClient.patch(`/mistakes/${m.id}/`, {
        solved_independently: nextIndep,
        reattempt_status: nextStatus,
      });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleStatusChange = async (m, nextStatus) => {
    setError("");
    if (nextStatus === "resolved" && !m.solved_independently) {
      setError(
        "Confirm 'Solved independently without notes' first before marking this mistake as Resolved."
      );
      return;
    }
    try {
      await apiClient.patch(`/mistakes/${m.id}/`, {
        reattempt_status: nextStatus,
        solved_independently: m.solved_independently,
      });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/mistakes/${id}/`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mistake Tracker</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Log incorrect approaches, missed patterns, and mark resolved only after solving again independently.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
        >
          <Plus className="w-4 h-4" />
          {showForm ? "Close Form" : "Record Mistake"}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 rounded-xl border border-indigo-200 dark:border-indigo-900 p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Log New Study Mistake
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <select
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value, topic: "" })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Linked Topic (boosts revision priority)
              </label>
              <select
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="">Optional — Select topic</option>
                {topics
                  .filter((t) => !form.subject || t.subject_id === Number(form.subject))
                  .slice(0, 60)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Question or Topic</label>
              <input
                type="text"
                required
                placeholder="e.g. First Repeating Element / select_related vs prefetch_related"
                value={form.question_or_topic}
                onChange={(e) => setForm({ ...form, question_or_topic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">What Pattern I Missed</label>
              <input
                type="text"
                placeholder="e.g. Two-pass Frequency Map / Complement lookup before insert"
                value={form.missed_pattern}
                onChange={(e) => setForm({ ...form, missed_pattern: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">My Incorrect Approach</label>
              <textarea
                rows={2}
                required
                value={form.incorrect_approach}
                onChange={(e) => setForm({ ...form, incorrect_approach: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Correct Approach</label>
              <textarea
                rows={2}
                required
                value={form.correct_approach}
                onChange={(e) => setForm({ ...form, correct_approach: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Why I Made the Mistake</label>
            <textarea
              rows={2}
              required
              value={form.why_mistake_happened}
              onChange={(e) => setForm({ ...form, why_mistake_happened: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Mistake"}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm"
        >
          <option value="all">All Subjects</option>
          <option value="dsa">DSA</option>
          <option value="python">Python</option>
          <option value="django-drf">Django + DRF</option>
          <option value="sql-postgresql">SQL + PostgreSQL</option>
        </select>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={unresolvedOnly}
            onChange={(e) => setUnresolvedOnly(e.target.checked)}
            className="w-4 h-4 rounded text-indigo-600"
          />
          <span>Show Unresolved Mistakes Only</span>
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading mistakes..." />
      ) : mistakes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <AlertTriangle className="w-7 h-7 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No mistakes logged matching these filters
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m) => (
            <div
              key={m.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: m.subject_color }}
                    >
                      {m.subject_name}
                    </span>
                    <span className="text-xs text-slate-500">{m.date}</span>
                    {m.missed_pattern && (
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Pattern: {m.missed_pattern}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {m.question_or_topic}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={m.reattempt_status}
                    onChange={(e) => handleStatusChange(m, e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                      m.reattempt_status === "resolved"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                    }`}
                  >
                    <option value="unresolved">Unresolved</option>
                    <option value="reattempted">Reattempted</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    title="Delete mistake"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50">
                  <div className="text-[11px] font-bold uppercase text-rose-700 dark:text-rose-400 mb-1">
                    Incorrect Approach
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{m.incorrect_approach}</p>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50">
                  <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-1">
                    Correct Approach
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{m.correct_approach}</p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <strong>Why it happened:</strong> {m.why_mistake_happened}
              </p>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={m.solved_independently}
                    onChange={() => handleToggleIndependent(m)}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <span>I solved this again independently without looking at notes</span>
                </label>
                {m.reattempt_status === "resolved" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolved Independently
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
