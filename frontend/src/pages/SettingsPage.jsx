import React, { useState } from "react";
import { Download, Moon, RotateCcw, Save, Sun, Trash2 } from "lucide-react";
import apiClient, { extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/LoadingSpinner";

export default function SettingsPage() {
  const { user, theme, toggleTheme, updateProfile } = useAuth();
  const [targetRole, setTargetRole] = useState(user?.target_role || "");
  const [experienceYears, setExperienceYears] = useState(user?.experience_years ?? 2);
  const [targetCompanies, setTargetCompanies] = useState(user?.target_companies || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setError("");
    setMessage("");
    try {
      await updateProfile({
        target_role: targetRole,
        experience_years: Number(experienceYears),
        target_companies: targetCompanies,
      });
      setMessage("Profile updated in PostgreSQL.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    setError("");
    try {
      const res = await apiClient.get("/settings/export/", {
        params: { format },
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: format === "csv" ? "text/csv;charset=utf-8;" : "application/json",
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `job_prep_progress.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setMessage(`Exported progress as ${format.toUpperCase()}.`);
    } catch (err) {
      setError(extractErrorMessage(err, "Export failed."));
    } finally {
      setExporting(false);
    }
  };

  const handleResetProgress = async (e) => {
    e.preventDefault();
    if (resetConfirmText.trim() !== "RESET") {
      setError("Please type RESET exactly to confirm.");
      return;
    }
    setResetting(true);
    setError("");
    try {
      await apiClient.post("/settings/reset-progress/", { confirmation: "RESET" });
      setShowResetModal(false);
      setResetConfirmText("");
      setMessage("All progress, revisions, mistakes, notes, and assessments have been reset.");
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Export, Appearance &amp; Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Manage your preparation profile, light/dark mode, progress exports, and safe data reset.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {message && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      {/* Profile Settings */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Preparation Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Target Role</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Experience (Years)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Target Companies</label>
          <input
            type="text"
            value={targetCompanies}
            onChange={(e) => setTargetCompanies(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>

      {/* Theme Toggle */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch between Light and Dark mode (persisted in your user profile).
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        </button>
      </div>

      {/* Export Progress */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Export Progress (CSV / JSON)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Download a complete snapshot of your study completions, spaced revisions, mistakes, notes, assessments, and project milestones from PostgreSQL.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("json")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("csv")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Reset Progress */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-rose-700 dark:text-rose-400">
            Reset Personal Progress
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clears your completions, revisions, mistakes, notes, and assessments while keeping the 107-day curriculum intact.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shrink-0 self-start"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Progress
        </button>
      </div>

      {/* Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setShowResetModal(false)}
          />
          <form
            onSubmit={handleResetProgress}
            className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              Confirm Progress Reset
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              This will permanently erase all your completed tasks, scheduled revisions, mistakes, personal notes, and assessment scores. Type <strong>RESET</strong> below to confirm.
            </p>
            <input
              type="text"
              required
              placeholder="Type RESET"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {resetting ? "Resetting..." : "Confirm Reset"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
