import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Users, FolderKanban, Wallet, CheckSquare, Globe2,
  Target, NotebookPen, CalendarHeart, Settings as SettingsIcon, Menu,
  Search, Bell, LogOut, X, MoreHorizontal, WifiOff
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../supabaseClient.js";
import "../styles/shell.css";

const groups = [
  { label: "OVERVIEW", items: [{ to: "/app", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "WORKSPACE", items: [
    { to: "/app/clients", label: "Clients", icon: Users },
    { to: "/app/projects", label: "Projects", icon: FolderKanban },
    { to: "/app/money", label: "Money", icon: Wallet },
    { to: "/app/tasks", label: "Tasks", icon: CheckSquare }
  ]},
  { label: "PERSONAL", items: [
    { to: "/app/portfolio", label: "Portfolio", icon: Globe2 },
    { to: "/app/goals", label: "Goals", icon: Target },
    { to: "/app/notes", label: "Notes", icon: NotebookPen },
    { to: "/app/birthdays", label: "Birthdays", icon: CalendarHeart }
  ]},
  { label: "SYSTEM", items: [{ to: "/app/settings", label: "Settings", icon: SettingsIcon }] }
];

export default function AppShell({ children }) {
  const { profile, user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [search, setSearch] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const location = useLocation();

  async function toggleNotifications() {
    if (!notificationOpen) {
      const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(12);
      setNotifications(data || []);
    }
    setNotificationOpen(v => !v);
  }

  async function markNotificationRead(id) {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    setNotifications(items => items.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  const quickSearch = async (event) => {
    if (event.key !== "Enter" || !search.trim()) return;
    const term = search.trim();
    const targets = [
      ["clients", "name,business_name,email"],
      ["projects", "title,type"],
      ["tasks", "title,description"],
      ["notes", "title,content"]
    ];
    const results = await Promise.all(targets.map(async ([table, columns]) => {
      const clauses = columns.split(",").map(column => `${column}.ilike.%${term}%`).join(",");
      const { data, error } = await supabase.from(table).select("id").or(clauses).limit(1);
      if (error) return null;
      return data?.length ? table : null;
    }));
    const found = results.find(Boolean);
    if (found) window.location.href = `/app/${found}`;
    else window.location.href = "/app/clients";
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">G</span>
          <span><strong>GHOST-OS</strong><small>DEVELOPER WORKSPACE</small></span>
          <button className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="side-nav">
          {groups.map(group => <div className="nav-group" key={group.label}>
            <span className="nav-caption">{group.label}</span>
            {group.items.map(item => {
              const Icon = item.icon;
              return <NavLink key={item.to} to={item.to} end={item.to === "/app"} className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}>
                <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>
              </NavLink>;
            })}
          </div>)}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{(profile?.full_name || user?.email || "G").slice(0,1).toUpperCase()}</div>
          <div className="user-copy"><strong>{profile?.full_name || "Developer"}</strong><small>Workspace admin</small></div>
          <button className="icon-button" onClick={signOut} title="Sign out"><LogOut size={17}/></button>
        </div>
      </aside>
      {open && <button className="mobile-backdrop" onClick={() => setOpen(false)} aria-label="Close navigation" />}
      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{location.pathname.split("/").filter(Boolean).at(-1)?.replace(/^app$/, "Dashboard")?.replace(/^\w/, c => c.toUpperCase())}</b></div>
          <div className="topbar-actions">
            {!online && <span className="offline-indicator"><WifiOff size={14}/> Offline</span>}
            <label className="global-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={quickSearch} placeholder="Search workspace..." /></label>
            <div className="notification-wrap">
              <button className="icon-button notification-button" title="Notifications" onClick={toggleNotifications}><Bell size={18}/></button>
              {notificationOpen && <div className="notification-popover"><div className="notification-head"><strong>Notifications</strong><button className="icon-button" onClick={()=>setNotificationOpen(false)}><X size={15}/></button></div>{notifications.length ? notifications.map(item=><button className={`notification-item ${item.read_at ? "read" : ""}`} key={item.id} onClick={()=>markNotificationRead(item.id)}><strong>{item.title}</strong><span>{item.body}</span><small>{item.kind || "Update"} · {new Date(item.created_at).toLocaleDateString()}</small></button>) : <p className="notification-empty">No notifications yet. Scheduled reminders will appear here.</p>}</div>}
            </div>
            <div className="top-avatar">{(profile?.full_name || "G").slice(0,1).toUpperCase()}</div>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <nav className="mobile-nav">
          {[
            ["/app", LayoutDashboard, "Home"],
            ["/app/clients", Users, "Clients"],
            ["/app/projects", FolderKanban, "Projects"],
            ["/app/money", Wallet, "Money"],
            ["/app/more", MoreHorizontal, "More"]
          ].map(([to, Icon, label]) => <NavLink key={to} to={to === "/app/more" ? "/app/settings" : to} end={to === "/app"} className={({isActive}) => isActive ? "mobile-nav-item active" : "mobile-nav-item"}><Icon size={19}/><span>{label}</span></NavLink>)}
        </nav>
      </div>
    </div>
  );
}
