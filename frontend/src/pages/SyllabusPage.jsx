import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, BookOpen, CheckCircle2, Search } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingSpinner";
import TaskDetailDrawer from "../components/TaskDetailDrawer";

export default function SyllabusPage() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [categories, setCategories] = useState([]);

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTopicDetail, setSelectedTopicDetail] = useState(null);

  const loadSubjects = async () => {
    try {
      const res = await apiClient.get("/syllabus/subjects/");
      setSubjects(res.data.subjects || []);
    } catch {
      // Handled by main load
    }
  };

  const loadTopics = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (subjectFilter !== "all") params.subject = subjectFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      const res = await apiClient.get("/syllabus/topics/", { params });
      setTopics(res.data.topics || []);
      setCategories(res.data.categories || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load syllabus."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadTopics();
    }, 180);
    return () => clearTimeout(t);
  }, [subjectFilter, categoryFilter, statusFilter, searchQuery]);

  const openTopicDetail = async (topicId) => {
    try {
      const res = await apiClient.get(`/syllabus/topics/${topicId}/`);
      const t = res.data;
      setSelectedTopicDetail({
        id: t.scheduled_sessions?.[0]?.task_id || null,
        study_task_id: t.scheduled_sessions?.[0]?.task_id || null,
        title: t.title,
        duration_minutes: t.scheduled_sessions?.[0]?.duration_minutes || null,
        subject: { id: t.subject, name: t.subject_name, slug: t.subject_slug, color: t.subject_color },
        topic: t,
        subtopics: t.subtopics,
        what_to_learn: t.what_to_learn,
        why_important: t.why_important,
        real_world_usage: t.real_world_usage,
        practical_task: t.practical_task,
        interview_questions: t.interview_questions,
        is_completed: t.is_completed,
        confidence_level: t.confidence_level === "not_started" ? "understood" : t.confidence_level,
        notes: t.notes || [],
      });
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Syllabus &amp; Topic Explorer
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Search across DSA (Arrays, Hashing, Two Pointers), Python, Django + DRF (with ORM SQL equivalents), and SQL + PostgreSQL.
        </p>
      </div>

      {/* Subject Progress Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => {
            setSubjectFilter("all");
            setCategoryFilter("all");
          }}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            subjectFilter === "all"
              ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40"
              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          }`}
        >
          <div className="text-sm font-bold text-slate-900 dark:text-white">All Subjects</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete 107-day curriculum
          </div>
        </button>

        {subjects.map((subj) => (
          <button
            key={subj.id}
            type="button"
            onClick={() => {
              setSubjectFilter(subj.slug);
              setCategoryFilter("all");
            }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              subjectFilter === subj.slug
                ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white">{subj.name}</span>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {subj.percentage}%
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subj.completed_tasks}/{subj.total_tasks} • {subj.daily_minutes}m/day
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${subj.percentage}%`, backgroundColor: subj.color }}
              />
            </div>
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics (e.g. Two Sum, select_related, window functions, decorators)..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="struggled">Struggled (High Priority)</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadTopics} />}

      {loading ? (
        <LoadingSpinner label="Searching syllabus topics..." />
      ) : topics.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          No syllabus topics match your current search/filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-indigo-400 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded text-white"
                      style={{ backgroundColor: topic.subject_color }}
                    >
                      {topic.subject_name}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {topic.category}
                    </span>
                    {topic.is_struggled && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        <AlertCircle className="w-3 h-3" /> Priority Review
                      </span>
                    )}
                  </div>
                  {topic.is_completed && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {topic.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {topic.what_to_learn}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {topic.scheduled_dates?.[0] ? (
                    <Link
                      to={`/calendar?date=${topic.scheduled_dates[0]}`}
                      className="hover:underline text-indigo-600 dark:text-indigo-400"
                    >
                      Scheduled: {topic.scheduled_dates[0]}
                    </Link>
                  ) : (
                    <span>Unscheduled</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openTopicDetail(topic.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-xs font-semibold transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskDetailDrawer
        task={selectedTopicDetail}
        isOpen={Boolean(selectedTopicDetail)}
        onClose={() => setSelectedTopicDetail(null)}
        allowEditTask={Boolean(selectedTopicDetail?.id)}
        onTaskUpdated={async () => {
          await loadSubjects();
          await loadTopics();
          if (selectedTopicDetail?.topic?.id) {
            await openTopicDetail(selectedTopicDetail.topic.id);
          }
        }}
      />
    </div>
  );
}
