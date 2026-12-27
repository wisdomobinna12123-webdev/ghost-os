import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Save,
  KeyRound,
  Trash2,
  UserRound,
  Palette,
  ShieldCheck,
  LoaderCircle,
  Camera,
} from "lucide-react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import { listRows } from "../lib/data.js";
import "../styles/pages.css";

const tables = [
  "profiles",
  "clients",
  "projects",
  "transactions",
  "tasks",
  "goals",
  "portfolio_entries",
  "notes",
  "birthdays",
  "notifications",
];

const currencies = [
  ["NGN", "₦ Nigerian Naira"],
  ["USD", "$ US Dollar"],
  ["GBP", "£ British Pound"],
  ["EUR", "€ Euro"],
  ["CAD", "CAD Canadian Dollar"],
  ["AUD", "AUD Australian Dollar"],
  ["GHS", "GH₵ Ghana Cedi"],
  ["KES", "KSh Kenyan Shilling"],
  ["ZAR", "R South African Rand"],
];

export default function Settings() {
  const { user, profile, setProfile, signOut, updateProfile, uploadAvatar } =
    useAuth();
  const [form, setForm] = useState({});
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [avatarPreview, setAvatarPreview] = useState("");

  useEffect(() => {
    if (profile)
      setForm({
        full_name: profile.full_name || "",
        username: profile.username || "",
        title: profile.title || "",
        whatsapp: profile.whatsapp || "",
        email: profile.email || user?.email || "",
        location: profile.location || "",
        github: profile.github || "",
        linkedin: profile.linkedin || "",
        skills: profile.skills || "",
        availability: profile.availability || "available",
        bio: profile.bio || "",
        currency: profile.currency || "NGN",
        theme: profile.theme || "dark",
        notifications_enabled: profile.notifications_enabled !== false,
      });
  }, [profile, user]);

  const completeness = useMemo(() => {
    const fields = [
      profile?.avatar_url,
      form.full_name,
      form.username,
      form.title,
      form.whatsapp,
      form.email,
      form.location,
      form.github,
      form.skills,
      form.bio,
    ];
    const filled = fields.filter((value) => String(value || "").trim()).length;
    return Math.round((filled / fields.length) * 100);
  }, [form, profile?.avatar_url]);

  const change = (e) =>
    setForm((v) => ({
      ...v,
      [e.target.name]:
        e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusy("avatar");
    setError("");
    setMessage("");
    setAvatarPreview(URL.createObjectURL(file));

    try {
      await uploadAvatar(file);
      setMessage("Profile picture updated.");
    } catch (err) {
      setError(err.message);
      setAvatarPreview("");
    } finally {
      setBusy("");
      e.target.value = "";
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy("profile");
    setError("");
    setMessage("");

    try {
      const data = await updateProfile({
        ...form,
        username: form.username?.trim().toLowerCase().replace(/\s+/g, "-"),
        whatsapp: form.whatsapp?.replace(/\D/g, "").replace(/^0/, "234"),
      });
      setProfile(data);
      setMessage("Profile and preferences saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setBusy("password");
    setError("");
    setMessage("");
    const { error: e1 } = await supabase.auth.updateUser({ password });
    if (e1) setError(e1.message);
    else {
      setMessage("Password updated successfully.");
      setPassword("");
    }
    setBusy("");
  }

  async function exportData(format) {
    setBusy("export");
    setError("");
    try {
      const data = {};
      for (const table of tables) {
        try {
          data[table] = await listRows(table);
        } catch {
          data[table] = [];
        }
      }
      const content =
        format === "json"
          ? JSON.stringify(data, null, 2)
          : tables
              .map(
                (t) =>
                  `${t}\n${(data[t] || [])
                    .map((row) =>
                      Object.values(row)
                        .map((v) => JSON.stringify(v ?? ""))
                        .join(","),
                    )
                    .join("\n")}`,
              )
              .join("\n\n");
      const blob = new Blob([content], {
        type: format === "json" ? "application/json" : "text/csv",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ghost-os-backup-${new Date().toISOString().slice(0, 10)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(`Your ${format.toUpperCase()} backup was exported.`);
    } catch (e) {
      setError(e.message);
    }
    setBusy("");
  }

  async function deleteAccount() {
    const confirmed = window.prompt(
      "Type DELETE to permanently delete your account and workspace data.",
    );
    if (confirmed !== "DELETE") return;
    setBusy("delete");
    setError("");
    setMessage("");
    try {
      const { error: deleteError } = await supabase.functions.invoke(
        "delete-account",
        { method: "POST" },
      );
      if (deleteError) throw deleteError;
      await signOut();
      window.location.href = "/login";
    } catch (e) {
      setError(
        `Account deletion failed: ${e.message}. Confirm the delete-account Edge Function is deployed and configured.`,
      );
    } finally {
      setBusy("");
    }
  }

  const avatarSrc = avatarPreview || profile?.avatar_url;
  const avatarLetter = (form.full_name || user?.email || "G")
    .slice(0, 1)
    .toUpperCase();

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">WORKSPACE CONTROL</span>
          <h1>Profile & Settings</h1>
          <p>Manage your identity, preferences, security and data.</p>
        </div>
      </div>
      {message && <div className="notice notice-success">{message}</div>}
      {error && <div className="notice notice-error">{error}</div>}
      <div className="settings-grid">
        <form className="panel settings-panel" onSubmit={save}>
          <div className="panel-heading">
            <div>
              <h2>
                <UserRound size={17} /> Profile & preferences
              </h2>
              <p>Your public identity and workspace defaults.</p>
            </div>
          </div>

          <div className="profile-editor-head">
            <label className="profile-avatar-upload" title="Change profile picture">
              {avatarSrc ? (
                <img src={avatarSrc} alt="Profile" />
              ) : (
                <span>{avatarLetter}</span>
              )}
              <span className="profile-avatar-camera">
                {busy === "avatar" ? (
                  <LoaderCircle className="spin" size={15} />
                ) : (
                  <Camera size={15} />
                )}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                hidden
              />
            </label>
            <div className="profile-completeness">
              <strong>{form.full_name || "Developer"}</strong>
              <small>{form.title || "Complete your profile"}</small>
              <div className="progress-track">
                <i style={{ width: `${completeness}%` }} />
              </div>
              <small>Profile {completeness}% complete</small>
            </div>
          </div>

          <div className="settings-fields">
            {[
              ["full_name", "Full name"],
              ["username", "Username"],
              ["title", "Professional title"],
              ["whatsapp", "WhatsApp"],
              ["email", "Email"],
              ["location", "Location"],
              ["github", "GitHub"],
              ["linkedin", "LinkedIn"],
            ].map(([key, label]) => (
              <label className="form-field" key={key}>
                <span>{label}</span>
                <input name={key} value={form[key] || ""} onChange={change} />
              </label>
            ))}

            <label className="form-field field-full">
              <span>Skills</span>
              <input
                name="skills"
                value={form.skills || ""}
                onChange={change}
                placeholder="React, Supabase, UI Design"
              />
            </label>

            <label className="form-field field-full">
              <span>Bio</span>
              <textarea
                name="bio"
                value={form.bio || ""}
                onChange={change}
                rows={3}
              />
            </label>

            <label className="form-field">
              <span>Availability</span>
              <select
                name="availability"
                value={form.availability || "available"}
                onChange={change}
              >
                <option value="available">Available for work</option>
                <option value="busy">Busy</option>
                <option value="unavailable">Not available</option>
              </select>
            </label>

            <label className="form-field">
              <span>Display currency</span>
              <select
                name="currency"
                value={form.currency || "NGN"}
                onChange={change}
              >
                {currencies.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
              <small>
                Money will be converted for display. Your saved amounts will
                not change.
              </small>
            </label>

            <label className="form-field">
              <span>Theme</span>
              <select
                name="theme"
                value={form.theme || "dark"}
                onChange={change}
              >
                <option value="dark">Dark Luxury</option>
                <option value="light">Light Luxury</option>
              </select>
            </label>

            <label className="toggle-field field-full">
              <input
                type="checkbox"
                name="notifications_enabled"
                checked={!!form.notifications_enabled}
                onChange={change}
              />{" "}
              Enable workspace notifications
            </label>
          </div>
          <button
            className="button button-primary"
            disabled={busy === "profile"}
          >
            <Save size={16} /> Save changes
          </button>
        </form>

        <div className="panel settings-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <KeyRound size={17} /> Account security
              </h2>
              <p>Update your authentication password.</p>
            </div>
          </div>
          <form onSubmit={changePassword} className="stack-form">
            <label className="form-field">
              <span>New password</span>
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <button
              className="button button-secondary"
              disabled={busy === "password"}
            >
              <ShieldCheck size={16} /> Update password
            </button>
          </form>
          <div className="settings-divider" />
          <div className="panel-heading">
            <div>
              <h2>
                <Download size={17} /> Backup workspace
              </h2>
              <p>Export your private data for safekeeping.</p>
            </div>
          </div>
          <div className="button-row">
            <button
              className="button button-secondary"
              onClick={() => exportData("json")}
            >
              <Download size={15} /> JSON backup
            </button>
            <button
              className="button button-secondary"
              onClick={() => exportData("csv")}
            >
              <Download size={15} /> CSV export
            </button>
          </div>
          <div className="settings-divider" />
          <div className="panel-heading">
            <div>
              <h2>
                <Palette size={17} /> Public profile
              </h2>
              <p>Your portfolio is separate from your private workspace.</p>
            </div>
          </div>
          <a
            className="text-link"
            href={`/u/${profile?.username || ""}`}
            target="_blank"
            rel="noreferrer"
          >
            Open public portfolio <ExternalLinkIcon />
          </a>
        </div>

        <div className="panel settings-panel danger-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <Trash2 size={17} /> Account actions
              </h2>
              <p>Sign out or request permanent account deletion.</p>
            </div>
          </div>
          <div className="button-row">
            <button className="button button-secondary" onClick={signOut}>
              Sign out
            </button>
            <button
              className="button button-danger"
              onClick={deleteAccount}
              disabled={busy === "delete"}
            >
              {busy === "delete" ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Trash2 size={15} />
              )}{" "}
              Delete account
            </button>
          </div>
          <small>
            Permanent deletion must run through the secured server-side function
            described in README.
          </small>
        </div>
      </div>
    </div>
  );
}
function ExternalLinkIcon() {
  return <span aria-hidden="true">↗</span>;
}