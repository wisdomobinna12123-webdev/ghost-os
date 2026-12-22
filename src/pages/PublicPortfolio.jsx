import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ExternalLink, Github, Globe2 } from "lucide-react";
import { supabase } from "../supabaseClient.js";
import "../styles/public.css";

export default function PublicPortfolio(){
  const {username}=useParams();const [data,setData]=useState(null);const [error,setError]=useState("");
  useEffect(()=>{supabase.rpc("get_public_portfolio",{p_username:username}).then(({data,error})=>{if(error)setError(error.message);else setData(data);});},[username]);
  if(error)return <div className="public-page"><h1>Portfolio unavailable</h1><p>{error}</p></div>;
  if(!data)return <div className="public-page"><p>Loading portfolio...</p></div>;
  return <div className="public-page"><header className="public-header"><Link to="/" className="auth-brand"><span className="brand-mark">G</span><strong>GHOST-OS</strong></Link><span>PUBLIC PORTFOLIO</span></header><section className="public-hero"><span className="eyebrow">INDEPENDENT DEVELOPER</span><h1>{data.profile?.full_name||username}</h1><h2>{data.profile?.title||"Developer"}</h2><p>{data.profile?.bio||"Building useful digital experiences."}</p><a className="button button-primary" href={`mailto:${data.profile?.email||""}`}>Contact developer</a></section><section className="public-work"><div className="section-title"><h2>Selected work</h2><span>{data.projects?.length||0} projects</span></div><div className="public-grid">{(data.projects||[]).map(project=><article className="public-project" key={project.id}><div className="project-art">{project.image_path ? <img src={supabase.storage.from("portfolio-assets").getPublicUrl(project.image_path).data.publicUrl} alt={project.title}/> : <Globe2 size={28}/>}</div><h3>{project.title}</h3><p>{project.description}</p><div className="tech-list">{String(project.tech_used||"").split(",").filter(Boolean).map(t=><span key={t}>{t.trim()}</span>)}</div>{project.live_url&&<a href={project.live_url} target="_blank" rel="noreferrer">View live project <ExternalLink size={14}/></a>}</article>)}</div></section><footer className="public-footer">Built with GHOST-OS · Private workspace, public work.</footer></div>;
}
