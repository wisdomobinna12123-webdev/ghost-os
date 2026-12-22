import { useEffect, useState } from "react";
import { ArrowUpRight, Users, FolderKanban, Wallet, AlertCircle, CheckCircle2, Plus, CalendarHeart, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { listRows } from "../lib/data.js";
import { greeting, money, percent, todayISO, dateLabel } from "../lib/format.js";
import "../styles/pages.css";

function Stat({ icon: Icon, label, value, note, tone = "gold" }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18}/></div><span className="stat-label">{label}</span><strong>{value}</strong><small className={tone === "red" ? "negative" : "positive"}>{note}</small></article>;
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [data, setData] = useState({ clients: [], projects: [], transactions: [], tasks: [], goals: [], birthdays: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all(["clients","projects","transactions","tasks","goals","birthdays"].map(async table => {
      try { return await listRows(table, { order: "created_at" }); } catch { return []; }
    })).then(rows => {
      if (active) setData(Object.fromEntries(["clients","projects","transactions","tasks","goals","birthdays"].map((k,i) => [k, rows[i]])));
    }).catch(err => setError(err.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [user?.id]);

  const month = new Date().toISOString().slice(0,7);
  const earned = data.transactions.filter(t => t.type === "income" && t.date?.startsWith(month)).reduce((s,t) => s + Number(t.amount || 0), 0);
  const owing = data.projects.reduce((s,p) => s + Math.max(0, Number(p.price || 0) - Number(p.paid_amount || 0)), 0);
  const todayTasks = data.tasks.filter(t => t.due_date === todayISO() && !t.completed).slice(0,3);
  const activeProjects = data.projects.filter(p => p.status !== "delivered").length;
  const goals = data.goals.slice(0,3);
  const monthSeries = Array.from({length:6}, (_, index) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5-index));
    const key = d.toISOString().slice(0,7);
    const income = data.transactions.filter(t => t.type === "income" && t.date?.startsWith(key)).reduce((sum,t) => sum + Number(t.amount || 0), 0);
    const expense = data.transactions.filter(t => t.type === "expense" && t.date?.startsWith(key)).reduce((sum,t) => sum + Number(t.amount || 0), 0);
    return { label: d.toLocaleDateString("en",{month:"short"}), income, expense };
  });
  const maxMonth = Math.max(1, ...monthSeries.flatMap(m => [m.income,m.expense]));
  const activity = [
    ...data.projects.map(r => ({ label: `Project updated: ${r.title}`, date: r.updated_at || r.created_at, kind: "Project" })),
    ...data.transactions.map(r => ({ label: `${r.type === "income" ? "Payment received" : "Expense recorded"} · ${money(r.amount, profile?.currency || "NGN")}`, date: r.created_at || r.date, kind: "Money" })),
    ...data.tasks.map(r => ({ label: `${r.completed ? "Task completed" : "Task added"} · ${r.title}`, date: r.updated_at || r.created_at, kind: "Task" }))
  ].filter(a => a.date).sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,5);
  const upcoming = [...data.birthdays, ...data.clients.filter(c => c.birthday).map(c => ({...c, birth_date:c.birthday, relationship:"Client"}))].filter((item,index,arr) => arr.findIndex(x => x.id === item.id) === index).filter(b => {
    if (!b.birth_date) return false;
    const now = new Date(), next = new Date(b.birth_date);
    next.setFullYear(now.getFullYear());
    const days = Math.ceil((new Date(next.toDateString()) - new Date(now.toDateString())) / 86400000);
    return days >= 0 && days <= 7;
  });

  return <div className="page-stack">
    <div className="page-heading dashboard-heading"><div><span className="eyebrow">{new Date().toLocaleDateString("en",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span><h1>{greeting()}, {profile?.full_name?.split(" ")[0] || "Developer"}</h1><p>Your workspace is ready. Here is what needs your attention.</p></div><Link className="button button-primary" to="/app/clients"><Plus size={17}/> Quick add</Link></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="stats-grid">
      <Stat icon={Users} label="Total clients" value={loading ? "—" : data.clients.length} note="Your client directory" tone="green"/>
      <Stat icon={FolderKanban} label="Active projects" value={loading ? "—" : activeProjects} note="Projects in progress"/>
      <Stat icon={Wallet} label="Earned this month" value={loading ? "—" : money(earned, profile?.currency || "NGN")} note="Recorded income" tone="green"/>
      <Stat icon={AlertCircle} label="Money owing" value={loading ? "—" : money(owing, profile?.currency || "NGN")} note="Unpaid project balances" tone="red"/>
      <Stat icon={CheckCircle2} label="Tasks due today" value={loading ? "—" : data.tasks.filter(t => t.due_date === todayISO() && !t.completed).length} note="Keep your focus"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel performance-panel"><div className="panel-heading"><div><h2>Workspace overview</h2><p>Project pipeline and financial snapshot</p></div><Link to="/app/projects">View projects <ArrowUpRight size={14}/></Link></div>
        <div className="overview-metrics"><div><small>Project pipeline</small><strong>{data.projects.length}</strong><span>total projects</span></div><div><small>Clients</small><strong>{data.clients.length}</strong><span>relationships</span></div><div><small>Transactions</small><strong>{data.transactions.length}</strong><span>records</span></div></div>
        <div className="mini-bars">{monthSeries.map((month) => <div className="month-bars" key={month.label}><i className="bar-income" style={{height:`${Math.max(3,month.income/maxMonth*100)}%`}}/><i className="bar-expense" style={{height:`${Math.max(3,month.expense/maxMonth*100)}%`}}/><small>{month.label}</small></div>)}</div>
        <div className="chart-legend"><span><i className="legend-gold"/> Income</span><span><i className="legend-green"/> Expenses</span></div>
      </section>
      <section className="panel focus-panel"><div className="panel-heading"><div><h2>Daily focus</h2><p>Your top three priorities</p></div><Link to="/app/tasks">All tasks <ArrowUpRight size={14}/></Link></div>
        {todayTasks.length ? todayTasks.map(task => <div className="focus-task" key={task.id}><span className="task-check"/><div><strong>{task.title}</strong><small>{task.priority || "Normal"} priority · {task.due_date}</small></div></div>) : <div className="empty-inline"><CheckCircle2 size={22}/><span>No tasks due today. Add a priority when you're ready.</span></div>}
      </section>
      <section className="panel goals-panel"><div className="panel-heading"><div><h2>Canada plan</h2><p>Your personal milestones</p></div><Link to="/app/goals">All goals <ArrowUpRight size={14}/></Link></div>
        {goals.length ? goals.map(goal => <div className="goal-progress" key={goal.id}><div><strong>{goal.title}</strong><span>{percent(goal.current_value, goal.target_value)}%</span></div><div className="progress-track"><i style={{width:`${percent(goal.current_value,goal.target_value)}%`}}/></div></div>) : <div className="empty-inline"><Target size={22}/><span>Your default goals will appear here after setup.</span></div>}
      </section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest changes in your workspace</p></div></div>
        {activity.length ? activity.map((item,index) => <div className="focus-task" key={`${item.kind}-${index}`}><span className="activity-dot"/><div><strong>{item.label}</strong><small>{dateLabel(item.date)} · {item.kind}</small></div></div>) : <div className="empty-inline"><CheckCircle2 size={22}/><span>Your workspace activity will appear here.</span></div>}
      </section>
      <section className="panel birthdays-panel"><div className="panel-heading"><div><h2>Birthdays this week</h2><p>Client and personal reminders</p></div><Link to="/app/birthdays">View all <ArrowUpRight size={14}/></Link></div>
        {upcoming.length ? upcoming.map(item => <div className="birthday-row" key={item.id}><CalendarHeart size={18}/><div><strong>{item.name}</strong><small>{dateLabel(item.birth_date)}</small></div></div>) : <div className="empty-inline"><CalendarHeart size={22}/><span>No birthdays in the next seven days.</span></div>}
      </section>
    </div>
    <div className="quick-actions"><Link to="/app/clients"><Plus size={16}/> Add client</Link><Link to="/app/projects"><Plus size={16}/> New project</Link><Link to="/app/money"><Plus size={16}/> Record money</Link><Link to="/app/tasks"><Plus size={16}/> Add task</Link></div>
  </div>;
}
