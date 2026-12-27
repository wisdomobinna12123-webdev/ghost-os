import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LoaderCircle,
  ShieldCheck,
  Github,
  Chrome,
  Eye,
  EyeOff,
} from "lucide-react";

import { supabase, isSupabaseConfigured } from "../supabaseClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/auth.css";

function friendlyError(message = "") {
  const msg = message.toLowerCase();
  if (msg.includes("invalid login credentials"))
    return "Email or password is incorrect. Please check and try again.";
  if (msg.includes("email not confirmed"))
    return "Please confirm your email first. Check your inbox for the confirmation link.";
  if (msg.includes("user already registered"))
    return "An account with this email already exists. Please login instead.";
  if (msg.includes("password should be at least"))
    return "Password is too short. Use at least 8 characters.";
  if (msg.includes("rate limit") || msg.includes("too many"))
    return "Too many attempts. Please wait a minute and try again.";
  if (msg.includes("failed to fetch") || msg.includes("network"))
    return "Network problem. Check your internet connection and try again.";
  return message || "Something went wrong. Please try again.";
}

export default function AuthPage({ mode = "login" }) {
  const isLogin = mode === "login";
  const { user, loading: authLoading } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState(
    () => localStorage.getItem("ghost-os-email") || "",
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      window.location.replace("/app");
    }
  }, [user, authLoading]);

  async function oauth(provider) {
    if (!isSupabaseConfigured || !supabase) {
      setError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart with npm run dev",
      );
      return;
    }
    setError("");
    setSuccess("");
    setBusy(provider);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) {
        setError(friendlyError(oauthError.message));
        setBusy("");
      }
    } catch (err) {
      setError(friendlyError(err.message));
      setBusy("");
    }
  }

  async function forgotPassword() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Enter your email above first, then click Forgot password.");
      return;
    }
    setError("");
    setSuccess("");
    setBusy("reset");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      { redirectTo: `${window.location.origin}/login` },
    );
    setBusy("");
    if (resetError) setError(friendlyError(resetError.message));
    else setSuccess("Password reset link sent. Check your email inbox.");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart.",
      );
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    setError("");
    setSuccess("");
    setBusy("email");
    try {
      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) throw signInError;
        localStorage.setItem("ghost-os-email", cleanEmail);
        window.location.replace("/app");
      } else {
        if (!name.trim()) throw new Error("Please enter your name.");
        if (password.length < 8)
          throw new Error("Password should be at least 8 characters.");
        const username = name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const { error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: name.trim(), username } },
        });
        if (signUpError) throw signUpError;
        localStorage.setItem("ghost-os-email", cleanEmail);
        setSuccess("Account created! Check your email to confirm, then login.");
      }
    } catch (err) {
      setError(friendlyError(err.message));
    } finally {
      setBusy("");
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-page">
        <section className="auth-story">
          <div className="auth-brand">
            <span className="brand-mark">G</span> GHOST-OS
          </div>
          <div className="story-copy">
            <h1>
              Your workspace, <em>secured.</em>
            </h1>
            <p>
              Manage clients, projects, money, tasks and portfolio in one calm
              place.
            </p>
          </div>
          <div className="story-foot">
            <ShieldCheck size={14} /> Secure • Private • Yours
          </div>
        </section>
        <section className="auth-form-side">
          <div className="auth-card">
            <span className="brand-mark">G</span>
            <h2>Connect your Supabase project</h2>
            <p>
              Add these to your <code>.env</code> file in the project root, then
              restart:
            </p>
            <div
              className="notice notice-error"
              style={{ marginTop: 16, textAlign: "left" }}
            >
              VITE_SUPABASE_URL=https://your-project.supabase.co
              <br />
              VITE_SUPABASE_ANON_KEY=your-anon-key
            </div>
            <p className="auth-legal" style={{ marginTop: 16 }}>
              After adding, run: <b>Ctrl + C</b> then <b>npm run dev</b>
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-brand">
          <span className="brand-mark">G</span> GHOST-OS
        </div>
        <div className="story-copy">
          <h1>
            Your workspace, <em>secured.</em>
          </h1>
          <p>
            Manage clients, projects, money, tasks and portfolio in one calm
            place. No noise, just work.
          </p>
        </div>
        <div className="story-foot">
          <ShieldCheck size={14} /> Secure • Private • Yours
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <span className="brand-mark">G</span>
          <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p>
            {isLogin
              ? "Login to continue to your workspace."
              : "Start your GHOST-OS workspace in 30 seconds."}
          </p>

          {error && <div className="notice notice-error">{error}</div>}
          {success && <div className="notice notice-success">{success}</div>}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wisdom Obinna"
                  autoComplete="name"
                  disabled={!!busy}
                  required
                />
              </label>
            )}
            <label className="form-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={!!busy}
                required
              />
            </label>
            <label className="form-field">
              <span>Password</span>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isLogin ? "Enter password" : "At least 8 characters"
                  }
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  minLength={isLogin ? 6 : 8}
                  disabled={!!busy}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {isLogin && (
              <div style={{ textAlign: "right", margin: "4px 0 12px" }}>
                <button
                  type="button"
                  className="text-link"
                  onClick={forgotPassword}
                  disabled={!!busy}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  {busy === "reset" ? "Sending..." : "Forgot password?"}
                </button>
              </div>
            )}

            <button
              type="submit"
              className="button button-primary auth-submit"
              disabled={!!busy}
            >
              {busy === "email" ? (
                <LoaderCircle className="spin" size={16} />
              ) : null}
              {busy === "email"
                ? "Please wait..."
                : isLogin
                  ? "Login"
                  : "Create Account"}
            </button>
          </form>

          <div className="auth-divider">OR CONTINUE WITH</div>

          <div className="oauth-row">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => oauth("google")}
              disabled={!!busy}
            >
              {busy === "google" ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Chrome size={16} />
              )}{" "}
              Google
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => oauth("github")}
              disabled={!!busy}
            >
              {busy === "github" ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Github size={16} />
              )}{" "}
              GitHub
            </button>
          </div>

          <p className="auth-switch">
            {isLogin ? (
              <>
                Don&apos;t have an account? <Link to="/signup">Create one</Link>
              </>
            ) : (
              <>
                Already have an account? <Link to="/login">Login</Link>
              </>
            )}
          </p>
          <span className="auth-legal">
            By continuing, you agree to our Terms and Privacy Policy.
          </span>
        </div>
      </section>
    </main>
  );
}
