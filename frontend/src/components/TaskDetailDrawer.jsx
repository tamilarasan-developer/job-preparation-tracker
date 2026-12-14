import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Code2,
  Database,
  Edit3,
  HelpCircle,
  Lightbulb,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";

export default function TaskDetailDrawer({
  task,
  isOpen,
  onClose,
  onTaskUpdated,
  allowEditTask = true,
}) {
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const [editForm, setEditForm] = useState({});

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState("");
  const [openAnswers, setOpenAnswers] = useState({});

  if (!isOpen || !task) return null;

  const topic = task.topic || task;
  const dsa = topic.dsa_details || {};
  const orm = topic.orm_details || {};
  const sql = topic.sql_details || {};
  const py = topic.python_details || {};
  const hasDsa = Object.keys(dsa).length > 0;
  const hasOrm = Object.keys(orm).length > 0;
  const hasSql = Boolean(sql.query_examples);
  const hasPy = Boolean(py.code_example);

  const startEditing = () => {
    setEditForm({
      title: task.title || "",
      duration_minutes: task.duration_minutes || 45,
      what_to_learn: task.what_to_learn || "",
      why_important: task.why_important || "",
      real_world_usage: task.real_world_usage || "",
      practical_task: task.practical_task || "",
      subtopicsText: (task.subtopics || []).join("\n"),
    });
    setEditError("");
    setEditing(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setEditError("");
    try {
      await apiClient.patch(`/tasks/${task.id}/`, {
        title: editForm.title.trim(),
        duration_minutes: Number(editForm.duration_minutes),
        what_to_learn: editForm.what_to_learn,
        why_important: editForm.why_important,
        real_world_usage: editForm.real_world_usage,
        practical_task: editForm.practical_task,
        subtopics: editForm.subtopicsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditing(false);
      if (onTaskUpdated) await onTaskUpdated();
    } catch (err) {
      setEditError(extractErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleComplete = async () => {
    try {
      await apiClient.post(`/tasks/${task.id}/toggle-completion/`, {
        is_completed: !task.is_completed,
        confidence_level: task.confidence_level || "understood",
      });
      if (onTaskUpdated) await onTaskUpdated();
    } catch (err) {
      alert(extractErrorMessage(err));
    }
  };

  const handleConfidenceChange = async (level) => {
    try {
      await apiClient.patch(`/topics/${topic.id}/confidence/`, {
        confidence_level: level,
      });
      if (onTaskUpdated) await onTaskUpdated();
    } catch (err) {
      alert(extractErrorMessage(err));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) {
      setNoteError("Please write note content before saving.");
      return;
    }
    setSavingNote(true);
    setNoteError("");
    try {
      await apiClient.post("/notes/", {
        study_task: task.study_task_id || (allowEditTask ? task.id : null),
        topic: topic.id,
        subject: task.subject?.id || task.subject_id || null,
        title: noteTitle.trim() || task.title,
        content: noteContent.trim(),
      });
      setNoteTitle("");
      setNoteContent("");
      if (onTaskUpdated) await onTaskUpdated();
    } catch (err) {
      setNoteError(extractErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await apiClient.delete(`/notes/${noteId}/`);
      if (onTaskUpdated) await onTaskUpdated();
    } catch (err) {
      alert(extractErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: task.subject?.color || task.subject_color || "#4f46e5" }}
              >
                {task.subject?.name || task.subject_name}
              </span>
              {topic.category && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {topic.category}
                </span>
              )}
              {task.duration_minutes && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {task.duration_minutes} mins
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {task.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {allowEditTask && task.id && !editing && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Task
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close detail"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Completion & Confidence Bar */}
          {allowEditTask && (
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={handleToggleComplete}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  task.is_completed
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                {task.is_completed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Completed (Schedules 5 Revisions)
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" /> Mark as Complete
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                  Mastery:
                </span>
                {[
                  { id: "understood", label: "Understood", cls: "emerald" },
                  { id: "needs_practice", label: "Needs Practice", cls: "amber" },
                  { id: "struggled", label: "Struggled (Priority)", cls: "rose" },
                ].map((opt) => {
                  const active = (task.confidence_level || "understood") === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleConfidenceChange(opt.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                        active
                          ? opt.cls === "rose"
                            ? "bg-rose-600 text-white border-rose-600"
                            : opt.cls === "amber"
                            ? "bg-amber-500 text-white border-amber-500"
                            : "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Edit Mode Form */}
          {editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4 p-4 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Edit Study Task Details</h3>
              {editError && (
                <div className="text-xs text-rose-600 dark:text-rose-400">{editError}</div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Task Title</label>
                  <input
                    type="text"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    min="5"
                    max="240"
                    required
                    value={editForm.duration_minutes}
                    onChange={(e) => setEditForm({ ...editForm, duration_minutes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Subtopics (one per line)</label>
                <textarea
                  rows={3}
                  value={editForm.subtopicsText}
                  onChange={(e) => setEditForm({ ...editForm, subtopicsText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">What to Learn</label>
                <textarea
                  rows={2}
                  value={editForm.what_to_learn}
                  onChange={(e) => setEditForm({ ...editForm, what_to_learn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Practical Coding Task</label>
                <textarea
                  rows={2}
                  value={editForm.practical_task}
                  onChange={(e) => setEditForm({ ...editForm, practical_task: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Core Learning Cards */}
              <div className="grid grid-cols-1 gap-4">
                {task.subtopics && task.subtopics.length > 0 && (
                  <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                      Subtopics Checklist
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {task.subtopics.map((sub, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      What to Learn
                    </h4>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {task.what_to_learn}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Why It Is Important
                      </h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {task.why_important}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Where Used in Real Projects
                      </h4>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {task.real_world_usage}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm mb-1.5">
                    <Lightbulb className="w-4 h-4" />
                    <span>Practical Coding Task</span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{task.practical_task}</p>
                </section>
              </div>

              {/* DSA 11-Part Structured Breakdown */}
              {hasDsa && (
                <section className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/15 p-4 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-sm">
                      <Code2 className="w-4 h-4" />
                      <span>DSA Pattern & Solution Walkthrough</span>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                      {dsa.pattern_name}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Problem Statement:{" "}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {dsa.problem_statement}
                      </span>
                    </div>
                    <pre className="code-block whitespace-pre-wrap">{dsa.examples}</pre>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        How to Identify Pattern:{" "}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {dsa.how_to_identify}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">
                          Brute-Force Approach
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          {dsa.brute_force}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase mb-1">
                          Optimal Approach
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          {dsa.optimal_approach}
                        </p>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase mb-1">
                        Python Solution
                      </div>
                      <pre className="code-block">{dsa.python_code}</pre>
                    </div>
                    {Array.isArray(dsa.line_by_line) && (
                      <div>
                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase mb-1">
                          Line-by-Line Explanation
                        </div>
                        <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                          {dsa.line_by_line.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div>
                        <span className="font-semibold">Dry Run: </span>
                        <span className="text-slate-700 dark:text-slate-300">{dsa.dry_run}</span>
                      </div>
                      <div>
                        <span className="font-semibold">Complexity: </span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                          {dsa.complexity}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold">Similar Practice Question: </span>
                        <span className="text-slate-700 dark:text-slate-300">
                          {dsa.similar_question}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* ORM 5-Part Structured Breakdown */}
              {hasOrm && (
                <section className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/15 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-sm">
                    <Database className="w-4 h-4" />
                    <span>Django ORM Deep Dive & SQL Equivalent</span>
                  </div>
                  <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    <p><strong>What it does:</strong> {orm.what_it_does}</p>
                    <p><strong>Why it is used:</strong> {orm.why_used}</p>
                    <p><strong>When to use it:</strong> {orm.when_to_use}</p>
                    <div>
                      <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
                        Practical Example
                      </div>
                      <pre className="code-block">{orm.practical_example}</pre>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
                        SQL Equivalent
                      </div>
                      <pre className="code-block">{orm.sql_equivalent}</pre>
                    </div>
                  </div>
                </section>
              )}

              {/* Python / SQL Code Examples */}
              {hasPy && (
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Python Reference Code
                  </div>
                  <pre className="code-block">{py.code_example}</pre>
                </section>
              )}
              {hasSql && (
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                  <div className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    PostgreSQL Query Example
                  </div>
                  <pre className="code-block">{sql.query_examples}</pre>
                </section>
              )}

              {/* Interview Questions */}
              {task.interview_questions && task.interview_questions.length > 0 && (
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                    <HelpCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Interview Questions</span>
                  </div>
                  <div className="space-y-2">
                    {task.interview_questions.map((iq, idx) => {
                      const shown = Boolean(openAnswers[idx]);
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/40"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="w-full text-left flex items-start justify-between gap-2 text-sm font-medium text-slate-800 dark:text-slate-100"
                          >
                            <span>Q{idx + 1}. {iq.question}</span>
                            <span className="text-xs text-indigo-600 dark:text-indigo-400 shrink-0">
                              {shown ? "Hide" : "Answer"}
                            </span>
                          </button>
                          {shown && (
                            <p className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                              {iq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Personal Notes Section */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Personal Notes (Saved to PostgreSQL)
                </h3>
                {task.notes && task.notes.length > 0 && (
                  <div className="space-y-2">
                    {task.notes.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          {n.title && (
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-0.5">
                              {n.title}
                            </div>
                          )}
                          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                            {n.content}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(n.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                          title="Delete note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddNote} className="space-y-2.5">
                  {noteError && (
                    <div className="text-xs text-rose-600 dark:text-rose-400">{noteError}</div>
                  )}
                  <input
                    type="text"
                    placeholder="Note heading (optional)"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <textarea
                    rows={2}
                    placeholder="Write your takeaway, edge cases, or mental cues..."
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingNote}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {savingNote ? "Saving Note..." : "Save Personal Note"}
                  </button>
                </form>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
