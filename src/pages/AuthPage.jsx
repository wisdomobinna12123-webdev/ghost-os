import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle, ShieldCheck, Github, Chrome } from "lucide-react";

import { supabase, isSupabaseConfigured } from "../supabaseClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/auth.css";

export default function AuthPage({ mode = "login" }) {
  const isLogin = mode === "login";
  const { user, loading: authLoading } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setError("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart with npm run dev");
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
        setError(oauthError.message);
        setBusy("");
      }
    } catch (err) {
      setError(err.message || "OAuth failed. Please try again.");
      setBusy("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart.");
      return;
    }
    setError("");
    setSuccess("");
    setBusy("email");
    try {
      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        window.location.replace("/app");
      } else {
        if (!name.trim()) throw new Error("Please enter your name.");
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim(), username: name.trim() } },
        });
        if (signUpError) throw signUpError;
        setSuccess("Account created! Check your email to confirm, then login.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-page">
        <section className="auth-story">
          <div className="auth-brand"><span className="brand-mark">G</span> GHOST-OS</div>
          <div className="story-copy">
            <h1>Your workspace, <em>secured.</em></h1>
            <p>Manage clients, projects, money, tasks and portfolio in one calm place.</p>
          </div>
          <div className="story-foot"><ShieldCheck size={14} /> Secure • Private • Yours</div>
        </section>
        <section className="auth-form-side">
          <div className="auth-card">
            <span className="brand-mark">G</span>
            <h2>Connect your Supabase project</h2>
            <p>Add these to your <code>.env</code> file in the project root, then restart:</p>
            <div className="notice notice-error" style={{ marginTop: 16, textAlign: "left" }}>
              VITE_SUPABASE_URL=https://your-project.supabase.co<br />
              VITE_SUPABASE_ANON_KEY=your-anon-key
            </div>
            <p className="auth-legal" style={{ marginTop: 16 }}>After adding, run: <b>Ctrl + C</b> then <b>npm run dev</b></p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="auth-brand"><span className="brand-mark">G</span> GHOST-OS</div>
        <div className="story-copy">
          <h1>Your workspace, <em>secured.</em></h1>
          <p>Manage clients, projects, money, tasks and portfolio in one calm place. No noise, just work.</p>
        </div>
        <div className="story-foot"><ShieldCheck size={14} /> Secure • Private • Yours</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <span className="brand-mark">G</span>
          <h2>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p>{isLogin ? "Login to continue to your workspace." : "Start your GHOST-OS workspace in 30 seconds."}</p>

          {error && <div className="notice notice-error">{error}</div>}
          {success && <div className="notice notice-success">{success}</div>}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <label className="form-field">
                <span>Full Name</span>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ghost Dev" required />
              </label>
            )}
            <label className="form-field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" minLength={6} required />
            </label>
            <button type="submit" className="button button-primary auth-submit" disabled={!!busy}>
              {busy === "email" ? <LoaderCircle className="spin" size={16} /> : null}
              {busy === "email" ? "Please wait..." : isLogin ? "Login" : "Create Account"}
            </button>
          </form>

          <div className="auth-divider">OR CONTINUE WITH</div>

          <div className="oauth-row">
            <button type="button" className="button button-secondary" onClick={() => oauth("google")} disabled={!!busy}>
              {busy === "google" ? <LoaderCircle className="spin" size={16} /> : <Chrome size={16} />} Google
            </button>
            <button type="button" className="button button-secondary" onClick={() => oauth("github")} disabled={!!busy}>
              {busy === "github" ? <LoaderCircle className="spin" size={16} /> : <Github size={16} />} GitHub
            </button>
          </div>

          <p className="auth-switch">
            {isLogin ? <>Don&apos;t have an account? <Link to="/signup">Create one</Link></> : <>Already have an account? <Link to="/login">Login</Link></>}
          </p>
          <span className="auth-legal">By continuing, you agree to our Terms and Privacy Policy.</span>
        </div>
      </section>
    </main>
  );
}