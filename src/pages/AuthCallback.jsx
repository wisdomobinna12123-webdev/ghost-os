import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { supabase } from "../supabaseClient.js";
import "../styles/auth.css";

export default function AuthCallback() {
  const [error, setError] = useState("");
  const done = useRef(false);

  useEffect(() => {
    let active = true;

    const timeout = setTimeout(() => {
      if (active && !done.current) {
        setError("Sign-in timed out. Check Supabase Redirect URLs: add http://localhost:5173/auth/callback");
      }
    }, 8000);

    async function goToApp() {
      if (done.current) return;
      done.current = true;
      clearTimeout(timeout);
      window.location.replace("/app");
    }

    async function finish() {
      try {
        if (!supabase) throw new Error("Supabase not configured");

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" && session?.user) {
            subscription.unsubscribe();
            goToApp();
          }
        });

        const { data, error: sErr } = await supabase.auth.getSession();
        if (sErr) throw sErr;

        if (data?.session?.user) {
          subscription.unsubscribe();
          goToApp();
          return;
        }

        const code = new URLSearchParams(window.location.search).get("code");
        if (!data?.session && code) {
          const result = await supabase.auth.exchangeCodeForSession(code);
          if (result.error) throw result.error;
          if (result.data?.session?.user) {
            subscription.unsubscribe();
            goToApp();
            return;
          }
        }
      } catch (err) {
        console.error("OAuth callback:", err);
        if (active) {
          clearTimeout(timeout);
          setError(err.message || "Auth failed");
        }
      }
    }

    finish();
    return () => { active = false; clearTimeout(timeout); };
  }, []);

  return (
    <main className="auth-page callback-page">
      <section className="auth-card callback-card">
        <span className="brand-mark">G</span>
        {error ? (
          <>
            <ShieldAlert size={30} className="callback-error-icon" />
            <h2>Sign-in could not be completed</h2>
            <p className="muted">{error}</p>
            <Link className="button button-primary auth-submit" to="/login">Return to login</Link>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" size={30} />
            <h2>Securing your workspace</h2>
            <p className="muted">Authentication succeeded. Restoring your GHOST-OS session…</p>
          </>
        )}
      </section>
    </main>
  );
}