import React, { useEffect, useState } from "react";
import { Edit3, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadNotes = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (subjectFilter !== "all") params.subject = subjectFilter;
      if (search.trim()) params.search = search.trim();
      const [nRes, sRes] = await Promise.all([
        apiClient.get("/notes/", { params }),
        apiClient.get("/syllabus/subjects/"),
      ]);
      setNotes(nRes.data.results || nRes.data || []);
      setSubjects(sRes.data.subjects || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load notes."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadNotes();
    }, 180);
    return () => clearTimeout(t);
  }, [subjectFilter, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        subject: subjectId ? Number(subjectId) : null,
      };
      if (editingId) {
        await apiClient.patch(`/notes/${editingId}/`, payload);
      } else {
        await apiClient.post("/notes/", payload);
      }
      setEditingId(null);
      setTitle("");
      setContent("");
      setSubjectId("");
      await loadNotes();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (note) => {
    setEditingId(note.id);
    setTitle(note.title || "");
    setContent(note.content || "");
    setSubjectId(note.subject || "");
  };

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/notes/${id}/`);
      await loadNotes();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Personal Study Notes</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          All task notes and standalone revision cheat-sheets persisted in PostgreSQL.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadNotes} />}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {editingId ? "Edit Note" : "Create New Note"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value="">General / All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          rows={3}
          required
          placeholder="Write key interview takeaways, formulas, or ORM pitfalls..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        />
        <div className="flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setTitle("");
                setContent("");
                setSubjectId("");
              }}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Saving..." : editingId ? "Update Note" : "Add Note"}
          </button>
        </div>
      </form>

      <div className="flex flex-col sm:flex-row gap-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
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
      </div>

      {loading ? (
        <LoadingSpinner label="Loading personal notes..." />
      ) : notes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
          <StickyNote className="w-7 h-7 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No personal notes yet
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes.map((n) => (
            <div
              key={n.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-1">
                      {n.subject_name && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                          {n.subject_name}
                        </span>
                      )}
                      {n.topic_title && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {n.topic_title}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {n.title || "Untitled Note"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(n)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600"
                      title="Edit note"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(n.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      title="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {n.content}
                </p>
              </div>
              <div className="text-[11px] text-slate-400">
                Updated {new Date(n.updated_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
