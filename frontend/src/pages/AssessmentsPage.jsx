import React, { useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Save } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

export default function AssessmentsPage() {
  const [mode, setMode] = useState("weekly");
  const [weeklyList, setWeeklyList] = useState([]);
  const [monthlyList, setMonthlyList] = useState([]);
  const [selectedWeeklyIdx, setSelectedWeeklyIdx] = useState(0);
  const [selectedMonthlyIdx, setSelectedMonthlyIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const [weeklyDraft, setWeeklyDraft] = useState({});
  const [monthlyDraft, setMonthlyDraft] = useState({});

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [wRes, mRes] = await Promise.all([
        apiClient.get("/assessments/weekly/"),
        apiClient.get("/assessments/monthly/"),
      ]);
      const wItems = wRes.data.weekly_assessments || [];
      const mItems = mRes.data.monthly_assessments || [];
      setWeeklyList(wItems);
      setMonthlyList(mItems);
      if (wItems[selectedWeeklyIdx]) initWeeklyDraft(wItems[selectedWeeklyIdx]);
      if (mItems[selectedMonthlyIdx]) initMonthlyDraft(mItems[selectedMonthlyIdx]);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load assessments."));
    } finally {
      setLoading(false);
    }
  };

  const initWeeklyDraft = (item) => {
    setWeeklyDraft({
      dsa_score: item.dsa_score ?? "",
      python_score: item.python_score ?? "",
      django_score: item.django_score ?? "",
      sql_score: item.sql_score ?? "",
      mistake_review_notes: item.mistake_review_notes || "",
      next_week_focus: item.next_week_focus || item.live_stats?.recommended_focus || "",
      is_completed: item.is_completed,
    });
  };

  const initMonthlyDraft = (item) => {
    setMonthlyDraft({
      reflection_notes: item.reflection_notes || "",
      action_plan: item.action_plan || "",
      self_rating: item.self_rating ?? "",
      is_completed: item.is_completed,
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentWeekly = weeklyList[selectedWeeklyIdx];
  const currentMonthly = monthlyList[selectedMonthlyIdx];

  const handleSaveWeekly = async (e) => {
    e.preventDefault();
    if (!currentWeekly) return;
    setSaving(true);
    setSaveMessage("");
    setError("");
    try {
      const payload = {
        dsa_score: weeklyDraft.dsa_score === "" ? null : Number(weeklyDraft.dsa_score),
        python_score: weeklyDraft.python_score === "" ? null : Number(weeklyDraft.python_score),
        django_score: weeklyDraft.django_score === "" ? null : Number(weeklyDraft.django_score),
        sql_score: weeklyDraft.sql_score === "" ? null : Number(weeklyDraft.sql_score),
        mistake_review_notes: weeklyDraft.mistake_review_notes,
        next_week_focus: weeklyDraft.next_week_focus,
        is_completed: Boolean(weeklyDraft.is_completed),
      };
      const res = await apiClient.patch(`/assessments/weekly/${currentWeekly.id}/`, payload);
      const updated = [...weeklyList];
      updated[selectedWeeklyIdx] = res.data;
      setWeeklyList(updated);
      setSaveMessage("Weekly assessment saved to PostgreSQL.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMonthly = async (e) => {
    e.preventDefault();
    if (!currentMonthly) return;
    setSaving(true);
    setSaveMessage("");
    setError("");
    try {
      const payload = {
        reflection_notes: monthlyDraft.reflection_notes,
        action_plan: monthlyDraft.action_plan,
        self_rating: monthlyDraft.self_rating === "" ? null : Number(monthlyDraft.self_rating),
        is_completed: Boolean(monthlyDraft.is_completed),
      };
      const res = await apiClient.patch(`/assessments/monthly/${currentMonthly.id}/`, payload);
      const updated = [...monthlyList];
      updated[selectedMonthlyIdx] = res.data;
      setMonthlyList(updated);
      setSaveMessage("Monthly assessment saved to PostgreSQL.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading weekly and monthly assessments..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Weekly &amp; Monthly Assessments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Every Sunday review + End-of-Month progress audits calculated directly from your database records.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setMode("weekly");
              setSaveMessage("");
            }}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              mode === "weekly"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            Sunday Weekly ({weeklyList.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("monthly");
              setSaveMessage("");
            }}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              mode === "monthly"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            Monthly ({monthlyList.length})
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAll} />}
      {saveMessage && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
          {saveMessage}
        </div>
      )}

      {mode === "weekly" && currentWeekly && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Week Selector */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 max-h-[680px] overflow-y-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2 pb-1">
              15 Sunday Assessments
            </h2>
            {weeklyList.map((w, idx) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWeeklyIdx(idx);
                  initWeeklyDraft(w);
                  setSaveMessage("");
                }}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  idx === selectedWeeklyIdx
                    ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Week {w.week_number} • {w.sunday_date}
                  </span>
                  {w.is_completed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <span>
                    {w.live_stats.completed_count}/{w.live_stats.total_tasks} tasks (
                    {w.live_stats.completion_pct}%)
                  </span>
                  {w.overall_score !== null && (
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      Score: {w.overall_score}%
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* Weekly Detail */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {currentWeekly.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live completion: {currentWeekly.live_stats.completed_count} /{" "}
                  {currentWeekly.live_stats.total_tasks} tasks ({currentWeekly.live_stats.completion_pct}%)
                </p>
              </div>
              {currentWeekly.overall_score !== null && (
                <div className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-sm font-bold">
                  Overall Score: {currentWeekly.overall_score}%
                </div>
              )}
            </div>

            {/* Topics Completed & Not Completed */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 p-4">
                <h3 className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-2">
                  Topics Completed This Week ({currentWeekly.live_stats.topics_completed.length})
                </h3>
                {currentWeekly.live_stats.topics_completed.length === 0 ? (
                  <p className="text-xs text-slate-500">No tasks completed in this week yet.</p>
                ) : (
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {currentWeekly.live_stats.topics_completed.map((t) => (
                      <li key={t.task_id} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          [{t.subject}] {t.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{t.date}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 p-4">
                <h3 className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400 mb-2">
                  Topics Not Completed ({currentWeekly.live_stats.topics_not_completed.length})
                </h3>
                {currentWeekly.live_stats.topics_not_completed.length === 0 ? (
                  <p className="text-xs text-emerald-600">All scheduled tasks completed!</p>
                ) : (
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                    {currentWeekly.live_stats.topics_not_completed.map((t) => (
                      <li key={t.task_id} className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          [{t.subject}] {t.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{t.date}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Practice Test & Interview Questions */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sunday Assessment Prompts (DSA, Python, Django, SQL)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-indigo-600 dark:text-indigo-400">
                    DSA Practice Test
                  </div>
                  {(currentWeekly.dsa_practice_prompts || []).map((p, i) => (
                    <div key={i} className="border-t border-slate-200 dark:border-slate-700 pt-1.5">
                      <div className="font-semibold">{p.topic}</div>
                      <div className="text-slate-600 dark:text-slate-400">{p.task}</div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    Python Interview Questions
                  </div>
                  {(currentWeekly.python_interview_questions || []).map((q, i) => (
                    <div key={i} className="border-t border-slate-200 dark:border-slate-700 pt-1.5">
                      <div className="font-semibold">{q.question}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">{q.answer}</div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-amber-600 dark:text-amber-400">
                    Django + DRF Interview Questions
                  </div>
                  {(currentWeekly.django_interview_questions || []).map((q, i) => (
                    <div key={i} className="border-t border-slate-200 dark:border-slate-700 pt-1.5">
                      <div className="font-semibold">{q.question}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">{q.answer}</div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-bold text-sky-600 dark:text-sky-400">
                    SQL Practice Questions
                  </div>
                  {(currentWeekly.sql_practice_questions || []).map((q, i) => (
                    <div key={i} className="border-t border-slate-200 dark:border-slate-700 pt-1.5">
                      <div className="font-semibold">{q.question}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">{q.answer}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mistake Review */}
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 p-4">
              <h3 className="text-xs font-bold uppercase text-rose-700 dark:text-rose-400 mb-2">
                Mistakes Recorded ({currentWeekly.live_stats.mistakes_this_week.length} this week •{" "}
                {currentWeekly.live_stats.unresolved_mistakes.length} unresolved total)
              </h3>
              {currentWeekly.live_stats.unresolved_mistakes.length === 0 ? (
                <p className="text-xs text-slate-500">No unresolved mistakes pending review.</p>
              ) : (
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {currentWeekly.live_stats.unresolved_mistakes.map((m) => (
                    <li key={m.id}>
                      • <strong>[{m.subject}]</strong> {m.question_or_topic}{" "}
                      {m.missed_pattern ? `(Missed: ${m.missed_pattern})` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Scores & Next Week Focus Form */}
            <form onSubmit={handleSaveWeekly} className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: "dsa_score", label: "DSA Score (%)" },
                  { key: "python_score", label: "Python Score (%)" },
                  { key: "django_score", label: "Django Score (%)" },
                  { key: "sql_score", label: "SQL Score (%)" },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold mb-1">{f.label}</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={weeklyDraft[f.key] ?? ""}
                      onChange={(e) => setWeeklyDraft({ ...weeklyDraft, [f.key]: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Mistake Review Notes</label>
                <textarea
                  rows={2}
                  value={weeklyDraft.mistake_review_notes || ""}
                  onChange={(e) =>
                    setWeeklyDraft({ ...weeklyDraft, mistake_review_notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Next Week&apos;s Focus</label>
                <textarea
                  rows={2}
                  value={weeklyDraft.next_week_focus || ""}
                  onChange={(e) =>
                    setWeeklyDraft({ ...weeklyDraft, next_week_focus: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(weeklyDraft.is_completed)}
                    onChange={(e) =>
                      setWeeklyDraft({ ...weeklyDraft, is_completed: e.target.checked })
                    }
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span>Mark Sunday Assessment Completed</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Weekly Assessment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mode === "monthly" && currentMonthly && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {monthlyList.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMonthlyIdx(idx);
                  initMonthlyDraft(m);
                  setSaveMessage("");
                }}
                className={`px-4 py-2 rounded-xl border text-sm font-semibold transition-colors ${
                  idx === selectedMonthlyIdx
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                }`}
              >
                {m.month_label} ({m.live_stats.overall_completion}%)
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {currentMonthly.month_label} Monthly Assessment
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {currentMonthly.start_date} to {currentMonthly.end_date} •{" "}
                  {currentMonthly.live_stats.completed_tasks} /{" "}
                  {currentMonthly.live_stats.total_tasks} tasks completed
                </p>
              </div>
              <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {currentMonthly.live_stats.overall_completion}% Complete
              </div>
            </div>

            {/* Subject-wise progress */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {currentMonthly.live_stats.subject_progress.map((s) => (
                <div
                  key={s.subject_id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex justify-between text-xs font-bold">
                    <span>{s.name}</span>
                    <span>{s.percentage}%</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {s.completed} / {s.total} sessions
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${s.percentage}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Weak, Strong, Pending Revisions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50">
                <h3 className="font-bold uppercase text-rose-700 dark:text-rose-400 mb-2">
                  Weak Topics ({currentMonthly.live_stats.weak_topics.length})
                </h3>
                {currentMonthly.live_stats.weak_topics.length === 0 ? (
                  <p className="text-slate-500">None flagged this month.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {currentMonthly.live_stats.weak_topics.map((t) => (
                      <li key={t.topic_id}>
                        • <strong>[{t.subject}]</strong> {t.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                <h3 className="font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-2">
                  Strong Topics ({currentMonthly.live_stats.strong_topics.length})
                </h3>
                {currentMonthly.live_stats.strong_topics.length === 0 ? (
                  <p className="text-slate-500">Complete topics to track strong areas.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {currentMonthly.live_stats.strong_topics.map((t) => (
                      <li key={t.topic_id}>
                        • <strong>[{t.subject}]</strong> {t.title}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/50">
                <h3 className="font-bold uppercase text-amber-700 dark:text-amber-400 mb-2">
                  Pending Revisions ({currentMonthly.live_stats.pending_revisions_count})
                </h3>
                {currentMonthly.live_stats.pending_revisions.length === 0 ? (
                  <p className="text-slate-500">No pending revisions in this month.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {currentMonthly.live_stats.pending_revisions.slice(0, 6).map((r) => (
                      <li key={r.id}>
                        • {r.topic} ({r.scheduled_date})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Weekly Results in Month */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-indigo-600" />
                Weekly Assessment Results
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border border-slate-200 dark:border-slate-800 rounded-lg">
                  <thead className="bg-slate-50 dark:bg-slate-800/60">
                    <tr>
                      <th className="p-2.5">Week</th>
                      <th className="p-2.5">Sunday</th>
                      <th className="p-2.5">DSA</th>
                      <th className="p-2.5">Python</th>
                      <th className="p-2.5">Django</th>
                      <th className="p-2.5">SQL</th>
                      <th className="p-2.5">Overall</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentMonthly.live_stats.weekly_results.map((wr) => (
                      <tr key={wr.id} className="border-t border-slate-200 dark:border-slate-800">
                        <td className="p-2.5 font-semibold">Week {wr.week_number}</td>
                        <td className="p-2.5">{wr.sunday_date}</td>
                        <td className="p-2.5">{wr.dsa_score ?? "—"}</td>
                        <td className="p-2.5">{wr.python_score ?? "—"}</td>
                        <td className="p-2.5">{wr.django_score ?? "—"}</td>
                        <td className="p-2.5">{wr.sql_score ?? "—"}</td>
                        <td className="p-2.5 font-bold">
                          {wr.overall_score !== null ? `${wr.overall_score}%` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monthly Reflection Form */}
            <form onSubmit={handleSaveMonthly} className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Monthly Reflection Notes</label>
                  <textarea
                    rows={3}
                    value={monthlyDraft.reflection_notes || ""}
                    onChange={(e) =>
                      setMonthlyDraft({ ...monthlyDraft, reflection_notes: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Next Month Action Plan</label>
                  <textarea
                    rows={3}
                    value={monthlyDraft.action_plan || ""}
                    onChange={(e) =>
                      setMonthlyDraft({ ...monthlyDraft, action_plan: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Readiness Rating (1–10)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={monthlyDraft.self_rating ?? ""}
                      onChange={(e) =>
                        setMonthlyDraft({ ...monthlyDraft, self_rating: e.target.value })
                      }
                      className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm font-medium mt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(monthlyDraft.is_completed)}
                      onChange={(e) =>
                        setMonthlyDraft({ ...monthlyDraft, is_completed: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <span>Mark Monthly Audit Done</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Monthly Assessment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
