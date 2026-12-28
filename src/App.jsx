import { Navigate, Route, Routes } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "./context/AuthContext.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import AuthCallback from "./pages/AuthCallback.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import WorkspacePage from "./pages/WorkspacePage.jsx";
import PlansPage from "./pages/PlansPage.jsx";
import Settings from "./pages/Settings.jsx";
import PublicPortfolio from "./pages/PublicPortfolio.jsx";
import PublicRequest from "./pages/PublicRequest.jsx";
import AppShell from "./components/AppShell.jsx";
import { ToastProvider } from "./components/Toast.jsx";
import { ConfirmProvider } from "./components/Confirm.jsx";
import BirthdaySurprise from "./components/BirthdaySurprise.jsx";

function Protected({ children }) {
  const { user, loading, configured } = useAuth();
  if (loading)
    return (
      <div className="screen-loader">
        <LoaderCircle className="spin" /> Loading workspace
      </div>
    );
  if (!configured)
    return (
      <div className="setup-screen">
        <div className="setup-card">
          <span className="brand-mark">G</span>
          <h1>Connect your Supabase project</h1>
          <p>
            Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file,
            then restart the development server.
          </p>
        </div>
      </div>
    );
  return user ? children : <Navigate to="/login" replace />;
}

function PrivateLayout({ children }) {
  return (
    <Protected>
      <AppShell>{children}</AppShell>
      <BirthdaySurprise />
    </Protected>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/app" replace />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/u/:username" element={<PublicPortfolio />} />
          <Route path="/u/:username/request" element={<PublicRequest />} />
          <Route
            path="/app"
            element={
              <PrivateLayout>
                <Dashboard />
              </PrivateLayout>
            }
          />
          <Route
            path="/app/settings"
            element={
              <PrivateLayout>
                <Settings />
              </PrivateLayout>
            }
          />
          <Route
            path="/app/plans"
            element={
              <PrivateLayout>
                <PlansPage />
              </PrivateLayout>
            }
          />
          {[
            "clients",
            "projects",
            "money",
            "tasks",
            "portfolio",
            "goals",
            "notes",
            "birthdays",
          ].map((module) => (
            <Route
              key={module}
              path={`/app/${module}`}
              element={
                <PrivateLayout>
                  <WorkspacePage module={module} />
                </PrivateLayout>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </ConfirmProvider>
    </ToastProvider>
  );
}
