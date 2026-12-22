import { useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../supabaseClient.js";
import { LoaderCircle, Send } from "lucide-react";
import "../styles/public.css";

export default function PublicRequest(){
  const {username}=useParams();const [form,setForm]=useState({name:"",business_name:"",email:"",phone:"",need:""});const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [done,setDone]=useState(false);
  const change=e=>setForm(v=>({...v,[e.target.name]:e.target.value}));
  async function submit(e){e.preventDefault();setBusy(true);setError("");const {error}=await supabase.rpc("submit_client_request",{p_username:username,p_name:form.name,p_business_name:form.business_name,p_email:form.email,p_phone:form.phone,p_need:form.need});if(error)setError(error.message);else setDone(true);setBusy(false);}
  return <div className="public-page request-page"><div className="request-card"><span className="brand-mark">G</span><span className="eyebrow">PROJECT ENQUIRY</span><h1>Let's build something useful.</h1><p>Send a project request. The developer will follow up with you.</p>{done?<div className="notice notice-success">Your request has been submitted successfully.</div>:<form onSubmit={submit} className="stack-form">{[["name","Your name"],["business_name","Business name"],["email","Email address"],["phone","Phone / WhatsApp"],["need","What do you need?"]].map(([name,label])=><label className="form-field" key={name}><span>{label}</span>{name==="need"?<textarea name={name} value={form[name]} onChange={change} required rows={4}/>:<input name={name} value={form[name]} onChange={change} type={name==="email"?"email":"text"} required={name==="name"||name==="email"}/>}</label>)}{error&&<p className="form-error">{error}</p>}<button className="button button-primary" disabled={busy}>{busy?<LoaderCircle className="spin"/>:<Send size={16}/>} Submit request</button></form>}</div></div>;
}
