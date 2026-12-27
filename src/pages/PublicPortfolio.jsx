import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ExternalLink, Github, Globe2, ArrowLeft, Linkedin, MapPin, MessageCircle, Mail, Link2, Check } from "lucide-react";
import { supabase } from "../supabaseClient.js";
import "../styles/public.css";

const asUrl = (v) => (!v ? "" : /^https?:\/\//i.test(v) ? v : `https://${v}`);
const splitList = (v) => [...new Set(String(v || "").split(",").map((s) => s.trim()).filter(Boolean))];

export default function PublicPortfolio() {
  const { username } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.rpc("get_public_portfolio", { p_username: username }).then(({ data, error }) => {
      if (error) setError("This portfolio could not be loaded.");
      else if (!data?.profile) setError("This portfolio does not exist.");
      else setData(data);
    });
  }, [username]);

  useEffect(() => {
    if (!data?.profile) return;
    const p = data.profile;
    document.title = `${p.full_name || username} — ${p.title || "Developer"} | GHOST-OS`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", p.bio || `${p.full_name || username}, ${p.title || "developer"}. View selected work and contact details.`);
  }, [data, username]);

  const backButton = (
    <button className="button button-secondary" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>
      <ArrowLeft size={16} /> Back
    </button>
  );

  if (error) return <div className="public-page"><header className="public-header">{backButton}</header><div className="public-empty"><h1>Portfolio unavailable</h1><p>{error}</p></div></div>;
  if (!data) return (
    <div className="public-page">
      <header className="public-header">{backButton}</header>
      <section className="public-hero">
        <span className="skeleton-circle public-skeleton-avatar" />
        <span className="skeleton-line long" /><span className="skeleton-line medium" /><span className="skeleton-line short" />
      </section>
    </div>
  );

  const p = data.profile;
  const projects = data.projects || [];
  const skills = splitList(p.skills);
  const availability = { available: "Available for work", busy: "Currently busy", unavailable: "Not available" }[p.availability];

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  }

  return (
    <div className="public-page">
      <header className="public-header">
        <Link to="/" className="auth-brand"><span className="brand-mark">G</span><strong>GHOST-OS</strong></Link>
        <span>PUBLIC PORTFOLIO</span>
        <div className="public-header-actions">
          <button className="button button-secondary" onClick={share}>{copied ? <Check size={16} /> : <Link2 size={16} />} {copied ? "Copied" : "Share"}</button>
          {backButton}
        </div>
      </header>

      <section className="public-hero">
        {p.avatar_url ? <img className="public-avatar" src={p.avatar_url} alt={p.full_name || username} /> : <span className="public-avatar public-avatar-letter">{(p.full_name || username).slice(0, 1).toUpperCase()}</span>}
        <span className="eyebrow">INDEPENDENT DEVELOPER</span>
        <h1>{p.full_name || username}</h1>
        <h2>{p.title || "Developer"}</h2>
        <div className="public-meta">
          {availability && <span className={`availability ${p.availability}`}><i />{availability}</span>}
          {p.location && <span><MapPin size={14} /> {p.location}</span>}
        </div>
        <p>{p.bio || "Building useful digital experiences."}</p>
        {skills.length > 0 && <div className="tech-list public-skills">{skills.map((s) => <span key={s}>{s}</span>)}</div>}
        <div className="public-actions">
          {p.email && <a className="button button-primary" href={`mailto:${p.email}`}><Mail size={16} /> Contact developer</a>}
          {p.whatsapp && <a className="button button-secondary" href={`https://wa.me/${String(p.whatsapp).replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>}
          {p.github && <a className="public-social" href={asUrl(p.github)} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={18} /></a>}
          {p.linkedin && <a className="public-social" href={asUrl(p.linkedin)} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>}
        </div>
      </section>

      <section className="public-work">
        <div className="section-title"><h2>Selected work</h2><span>{projects.length} project{projects.length === 1 ? "" : "s"}</span></div>
        {projects.length === 0 ? (
          <div className="public-empty"><Globe2 size={28} /><h3>No published projects yet</h3><p>Check back soon, new work is on the way.</p></div>
        ) : (
          <div className="public-grid">
            {projects.map((project, i) => (
              <article className="public-project" key={project.id} style={{ animationDelay: `${i * 0.06}s` }}>
                <div className="project-art">
                  {project.image_path ? <img src={supabase.storage.from("portfolio-assets").getPublicUrl(project.image_path).data.publicUrl} alt={project.title} loading="lazy" /> : <Globe2 size={28} />}
                </div>
                <h3>{project.title}</h3>
                <p>{project.description || ""}</p>
                <div className="tech-list">{splitList(project.tech_used).map((t) => <span key={t}>{t}</span>)}</div>
                <div className="public-project-links">
                  {project.live_url && <a href={asUrl(project.live_url)} target="_blank" rel="noreferrer">View live project <ExternalLink size={14} /></a>}
                  {(project.github_url || project.repo_url) && <a href={asUrl(project.github_url || project.repo_url)} target="_blank" rel="noreferrer"><Github size={14} /> Code</a>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <footer className="public-footer">Built with GHOST-OS · Private workspace, public work.</footer>
    </div>
  );
}