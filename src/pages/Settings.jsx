import { useEffect, useState } from "react";
import { Download, Save, KeyRound, Trash2, UserRound, Palette, ShieldCheck, LoaderCircle } from "lucide-react";
import { supabase } from "../supabaseClient.js";
import { useAuth } from "../context/AuthContext.jsx";
import { listRows } from "../lib/data.js";
import "../styles/pages.css";

const tables=["profiles","clients","projects","transactions","tasks","goals","portfolio_entries","notes","birthdays","notifications"];

export default function Settings(){
  const {user,profile,refreshProfile,signOut}=useAuth();
  const [form,setForm]=useState({});
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{if(profile)setForm({full_name:profile.full_name||"",username:profile.username||"",title:profile.title||"",whatsapp:profile.whatsapp||"",email:profile.email||user.email||"",bio:profile.bio||"",currency:profile.currency||"NGN",theme:profile.theme||"dark",notifications_enabled:profile.notifications_enabled!==false});},[profile,user]);
  const change=e=>setForm(v=>({...v,[e.target.name]:e.target.type==="checkbox"?e.target.checked:e.target.value}));
  async function save(e){e.preventDefault();setBusy("profile");setError("");setMessage("");const {error:e1}=await supabase.from("profiles").update(form).eq("id",user.id);if(e1)setError(e1.message);else{await refreshProfile();setMessage("Profile and preferences saved.");}setBusy("");}
  async function changePassword(e){e.preventDefault();setBusy("password");setError("");setMessage("");const {error:e1}=await supabase.auth.updateUser({password});if(e1)setError(e1.message);else{setMessage("Password updated successfully.");setPassword("");}setBusy("");}
  async function exportData(format){setBusy("export");setError("");try{const data={};for(const table of tables){try{data[table]=await listRows(table);}catch{data[table]=[];}}const content=format==="json"?JSON.stringify(data,null,2):tables.map(t=>`${t}\n${(data[t]||[]).map(row=>Object.values(row).map(v=>JSON.stringify(v??"")).join(",")).join("\n")}`).join("\n\n");const blob=new Blob([content],{type:format==="json"?"application/json":"text/csv"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`ghost-os-backup-${new Date().toISOString().slice(0,10)}.${format}`;a.click();URL.revokeObjectURL(url);setMessage(`Your ${format.toUpperCase()} backup was exported.`);}catch(e){setError(e.message);}setBusy("");}
  async function deleteAccount(){
    const confirmed=window.prompt('Type DELETE to permanently delete your account and workspace data.');
    if(confirmed!=="DELETE")return;
    setBusy("delete");setError("");setMessage("");
    try{
      const {error:deleteError}=await supabase.functions.invoke("delete-account",{method:"POST"});
      if(deleteError)throw deleteError;
      await signOut();
      window.location.href="/login";
    }catch(e){setError(`Account deletion failed: ${e.message}. Confirm the delete-account Edge Function is deployed and configured.`);}
    finally{setBusy("");}
  }
  return <div className="page-stack"><div className="page-heading"><div><span className="eyebrow">WORKSPACE CONTROL</span><h1>Settings</h1><p>Manage your identity, preferences, security and data.</p></div></div>
    {message&&<div className="notice notice-success">{message}</div>}{error&&<div className="notice notice-error">{error}</div>}
    <div className="settings-grid">
      <form className="panel settings-panel" onSubmit={save}><div className="panel-heading"><div><h2><UserRound size={17}/> Profile & preferences</h2><p>Your public identity and workspace defaults.</p></div></div><div className="settings-fields">
        {["full_name","username","title","whatsapp","email"].map(key=><label className="form-field" key={key}><span>{({full_name:"Full name",username:"Username",title:"Professional title",whatsapp:"WhatsApp",email:"Email"})[key]}</span><input name={key} value={form[key]||""} onChange={change}/></label>)}
        <label className="form-field field-full"><span>Bio</span><textarea name="bio" value={form.bio||""} onChange={change} rows={3}/></label>
        <label className="form-field"><span>Currency</span><select name="currency" value={form.currency||"NGN"} onChange={change}><option value="NGN">₦ Nigerian Naira</option><option value="USD">$ US Dollar</option><option value="CAD">CAD Canadian Dollar</option></select></label>
        <label className="form-field"><span>Theme</span><select name="theme" value={form.theme||"dark"} onChange={change}><option value="dark">Dark Luxury</option><option value="light">Light Luxury</option></select></label>
        <label className="toggle-field field-full"><input type="checkbox" name="notifications_enabled" checked={!!form.notifications_enabled} onChange={change}/> Enable workspace notifications</label>
      </div><button className="button button-primary" disabled={busy==="profile"}><Save size={16}/> Save changes</button></form>
      <div className="panel settings-panel"><div className="panel-heading"><div><h2><KeyRound size={17}/> Account security</h2><p>Update your authentication password.</p></div></div><form onSubmit={changePassword} className="stack-form"><label className="form-field"><span>New password</span><input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="button button-secondary" disabled={busy==="password"}><ShieldCheck size={16}/> Update password</button></form>
      <div className="settings-divider"/><div className="panel-heading"><div><h2><Download size={17}/> Backup workspace</h2><p>Export your private data for safekeeping.</p></div></div><div className="button-row"><button className="button button-secondary" onClick={()=>exportData("json")}><Download size={15}/> JSON backup</button><button className="button button-secondary" onClick={()=>exportData("csv")}><Download size={15}/> CSV export</button></div>
      <div className="settings-divider"/><div className="panel-heading"><div><h2><Palette size={17}/> Public profile</h2><p>Your portfolio is separate from your private workspace.</p></div></div><a className="text-link" href={`/u/${profile?.username||""}`} target="_blank" rel="noreferrer">Open public portfolio <ExternalLinkIcon/></a>
      </div>
      <div className="panel settings-panel danger-panel"><div className="panel-heading"><div><h2><Trash2 size={17}/> Account actions</h2><p>Sign out or request permanent account deletion.</p></div></div><div className="button-row"><button className="button button-secondary" onClick={signOut}>Sign out</button><button className="button button-danger" onClick={deleteAccount} disabled={busy==="delete"}>{busy==="delete"?<LoaderCircle className="spin" size={15}/>:<Trash2 size={15}/>} Delete account</button></div><small>Permanent deletion must run through the secured server-side function described in README.</small></div>
    </div>
  </div>;
}
function ExternalLinkIcon(){return <span aria-hidden="true">↗</span>}
