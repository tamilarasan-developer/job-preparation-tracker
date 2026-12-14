import React, { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoadingSpinner } from "./components/LoadingSpinner";
import Layout from "./components/Layout";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const SyllabusPage = lazy(() => import("./pages/SyllabusPage"));
const RevisionsPage = lazy(() => import("./pages/RevisionsPage"));
const AssessmentsPage = lazy(() => import("./pages/AssessmentsPage"));
const MistakesPage = lazy(() => import("./pages/MistakesPage"));
const ProjectPage = lazy(() => import("./pages/ProjectPage"));
const NotesPage = lazy(() => import("./pages/NotesPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingSpinner label="Restoring session..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
              <LoadingSpinner label="Loading page..." />
            </div>
          }
        >
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="syllabus" element={<SyllabusPage />} />
              <Route path="revisions" element={<RevisionsPage />} />
              <Route path="assessments" element={<AssessmentsPage />} />
              <Route path="mistakes" element={<MistakesPage />} />
              <Route path="project" element={<ProjectPage />} />
              <Route path="notes" element={<NotesPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
