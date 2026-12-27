import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Users,
  FolderKanban,
  Wallet,
  AlertCircle,
  CheckCircle2,
  Plus,
  CalendarHeart,
  Map,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { listRows } from "../lib/data.js";
import { greeting, money, todayISO, dateLabel } from "../lib/format.js";
import { celebrationToday } from "../lib/celebrations.js";
import { useToast } from "../components/Toast.jsx";
import "../styles/pages.css";

function Stat({
  icon: Icon,
  label,
  value,
  note,
  tone = "blue",
  noteTone,
  to,
  loading,
}) {
  return (
    <Link className="stat-card stat-card-link" to={to}>
      <div className="stat-top">
        <div className={`stat-icon ${tone}`}>
          <Icon size={18} />
        </div>
        <ArrowUpRight className="stat-arrow" size={16} />
      </div>
      <span className="stat-label">{label}</span>
      {loading ? <span className="stat-skeleton" /> : <strong>{value}</strong>}
      <small
        className={noteTone || (tone === "red" ? "negative" : "stat-note")}
      >
        {loading ? "Loading..." : note}
      </small>
    </Link>
  );
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [data, setData] = useState({
    clients: [],
    projects: [],
    transactions: [],
    tasks: [],
    goals: [],
    plans: [],
    birthdays: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const tables = [
      "clients",
      "projects",
      "transactions",
      "tasks",
      "goals",
      "plans",
      "birthdays",
    ];
    Promise.all(
      tables.map(async (table) => {
        try {
          return await listRows(table, { order: "created_at" });
        } catch {
          return [];
        }
      }),
    )
      .then((rows) => {
        if (active)
          setData(Object.fromEntries(tables.map((k, i) => [k, rows[i]])));
      })
      .catch((err) => active && toast.error(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [user?.id]); // eslint-disable-line

  const currency = profile?.currency || "NGN";
  const month = new Date().toISOString().slice(0, 7);
  const lastMonthDate = new Date();
  lastMonthDate.setDate(1);
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
  const lastMonth = lastMonthDate.toISOString().slice(0, 7);
  const earned = data.transactions
    .filter((t) => t.type === "income" && t.date?.startsWith(month))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const earnedLastMonth = data.transactions
    .filter((t) => t.type === "income" && t.date?.startsWith(lastMonth))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const earnedNote =
    earnedLastMonth === 0
      ? earned > 0
        ? "First income vs last month"
        : "No income recorded yet"
      : earned >= earnedLastMonth
        ? `Up ${money(earned - earnedLastMonth, currency)} from last month`
        : `Down ${money(earnedLastMonth - earned, currency)} from last month`;
  const owing = data.projects.reduce(
    (s, p) =>
      s + Math.max(0, Number(p.price || 0) - Number(p.paid_amount || 0)),
    0,
  );
  const today = todayISO();
  const openTasks = data.tasks.filter((t) => !t.completed && t.due_date);
  const overdueTasks = openTasks
    .filter((t) => t.due_date < today)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const dueTodayTasks = openTasks.filter((t) => t.due_date === today);
  const upcomingTasks = openTasks
    .filter((t) => t.due_date > today)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const focusTasks = [
    ...overdueTasks.map((t) => ({ ...t, focusStatus: "overdue" })),
    ...dueTodayTasks.map((t) => ({ ...t, focusStatus: "today" })),
    ...upcomingTasks.map((t) => ({ ...t, focusStatus: "upcoming" })),
  ].slice(0, 5);
  const owingProjects = data.projects.filter(
    (p) => Number(p.price || 0) - Number(p.paid_amount || 0) > 0,
  );
  const owingClients = new Set(
    owingProjects.map((p) => p.client_id).filter(Boolean),
  ).size;
  const inSevenDays = new Date();
  inSevenDays.setDate(inSevenDays.getDate() + 7);
  const inSevenDaysISO = inSevenDays.toISOString().slice(0, 10);
  const projectsDueThisWeek = data.projects.filter((p) => {
    const d = p.deadline || p.due_date;
    return p.status !== "Delivered" && d >= today && d <= inSevenDaysISO;
  }).length;
  const newClientsThisMonth = data.clients.filter((c) =>
    c.created_at?.startsWith(month),
  ).length;

  const attentionParts = [];
  if (overdueTasks.length)
    attentionParts.push(
      `${overdueTasks.length} task${overdueTasks.length === 1 ? "" : "s"} overdue`,
    );
  if (dueTodayTasks.length)
    attentionParts.push(`${dueTodayTasks.length} due today`);
  if (owing > 0)
    attentionParts.push(
      `${money(owing, currency)} owing${owingClients ? ` from ${owingClients} client${owingClients === 1 ? "" : "s"}` : ""}`,
    );
  if (projectsDueThisWeek)
    attentionParts.push(
      `${projectsDueThisWeek} project${projectsDueThisWeek === 1 ? "" : "s"} due this week`,
    );
  const attentionSummary = loading
    ? "Loading your workspace..."
    : attentionParts.length
      ? attentionParts.join(" · ")
      : "All clear. No overdue tasks or unpaid balances.";

  function daysLate(date) {
    const diff = Math.floor((new Date(today) - new Date(date)) / 86400000);
    return diff === 1 ? "1 day late" : `${diff} days late`;
  }

  const activeProjects = data.projects.filter(
    (p) => p.status !== "Delivered",
  ).length;
  const activePlans = data.plans
    .filter((p) => p.status !== "Completed")
    .slice(0, 3)
    .map((plan) => {
      const milestones = data.goals.filter(
        (g) => g.plan_id === plan.id && Number(g.target_value) > 0,
      );
      const progress = milestones.length
        ? Math.round(
            milestones.reduce(
              (sum, g) =>
                sum +
                Math.min(
                  100,
                  (Number(g.current_value || 0) / Number(g.target_value)) * 100,
                ),
              0,
            ) / milestones.length,
          )
        : 0;
      return { ...plan, progress, milestoneCount: milestones.length };
    });
  const monthSeries = Array.from({ length: 6 }, (_, index) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (5 - index));
    const key = d.toISOString().slice(0, 7);
    const income = data.transactions
      .filter((t) => t.type === "income" && t.date?.startsWith(key))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = data.transactions
      .filter((t) => t.type === "expense" && t.date?.startsWith(key))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    return {
      label: d.toLocaleDateString("en", { month: "short" }),
      income,
      expense,
    };
  });
  const maxMonth = Math.max(
    1,
    ...monthSeries.flatMap((m) => [m.income, m.expense]),
  );
  const activity = [
    ...data.projects.map((r) => ({
      label: `Project updated: ${r.title}`,
      date: r.updated_at || r.created_at,
      kind: "Project",
    })),
    ...data.transactions.map((r) => ({
      label: `${r.type === "income" ? "Payment received" : "Expense recorded"} · ${money(r.amount, currency)}`,
      date: r.created_at || r.date,
      kind: "Money",
    })),
    ...data.tasks.map((r) => ({
      label: `${r.completed ? "Task completed" : "Task added"} · ${r.title}`,
      date: r.updated_at || r.created_at,
      kind: "Task",
    })),
  ]
    .filter((a) => a.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const upcoming = [
    ...data.birthdays,
    ...data.clients
      .filter((c) => c.birthday)
      .map((c) => ({ ...c, birth_date: c.birthday, relationship: "Client" })),
  ]
    .filter(
      (item, index, arr) => arr.findIndex((x) => x.id === item.id) === index,
    )
    .filter((b) => {
      if (!b.birth_date) return false;
      const now = new Date(),
        next = new Date(b.birth_date);
      next.setFullYear(now.getFullYear());
      const days = Math.ceil(
        (new Date(next.toDateString()) - new Date(now.toDateString())) /
          86400000,
      );
      return days >= 0 && days <= 7;
    });

  const celebration = celebrationToday();
  const birthdaysToday = upcoming.filter((b) => {
    const now = new Date(),
      next = new Date(b.birth_date);
    next.setFullYear(now.getFullYear());
    return next.toDateString() === now.toDateString();
  });

  return (
    <div className="page-stack">
      <div className="page-heading dashboard-heading">
        <div>
          <span className="eyebrow">
            {new Date().toLocaleDateString("en", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
          <h1>
            {greeting()}, {profile?.full_name?.split(" ")[0] || "Developer"}
          </h1>
          <p
            className={
              overdueTasks.length ? "attention-text danger" : "attention-text"
            }
          >
            {attentionSummary}
          </p>
        </div>
        <Link className="button button-primary" to="/app/clients">
          <Plus size={17} /> Quick add
        </Link>
      </div>
      <div className={`celebration-banner ${celebration.tip ? "is-tip" : ""}`}>
        <span className="celebration-icon">
          {birthdaysToday.length ? "🎂" : celebration.icon}
        </span>
        <div>
          <strong>
            {birthdaysToday.length
              ? `Birthday today: ${birthdaysToday.map((b) => b.name).join(", ")}`
              : celebration.title}
          </strong>
          <p>
            {birthdaysToday.length
              ? "Send them a message from Birthdays."
              : celebration.message}
          </p>
        </div>
        {birthdaysToday.length > 0 && (
          <Link className="button button-secondary" to="/app/birthdays">
            Send wishes
          </Link>
        )}
      </div>
      <div className="stats-grid">
        <Stat
          icon={Users}
          label="Total clients"
          value={data.clients.length}
          note={
            newClientsThisMonth
              ? `${newClientsThisMonth} new this month`
              : "No new clients this month"
          }
          noteTone={newClientsThisMonth ? "positive" : "stat-note"}
          tone="blue"
          to="/app/clients"
          loading={loading}
        />
        <Stat
          icon={FolderKanban}
          label="Active projects"
          value={activeProjects}
          note={
            projectsDueThisWeek
              ? `${projectsDueThisWeek} due this week`
              : "Nothing due this week"
          }
          noteTone={projectsDueThisWeek ? "warning" : "stat-note"}
          tone="blue"
          to="/app/projects"
          loading={loading}
        />
        <Stat
          icon={Wallet}
          label="Earned this month"
          value={money(earned, currency)}
          note={earnedNote}
          noteTone={
            earned >= earnedLastMonth && earned > 0
              ? "positive"
              : earned < earnedLastMonth
                ? "negative"
                : "stat-note"
          }
          tone="green"
          to="/app/money"
          loading={loading}
        />
        <Stat
          icon={AlertCircle}
          label="Money owing"
          value={money(owing, currency)}
          note={
            owingClients
              ? `From ${owingClients} client${owingClients === 1 ? "" : "s"}`
              : "All balances clear"
          }
          noteTone={owing > 0 ? "negative" : "positive"}
          tone={owing > 0 ? "red" : "green"}
          to="/app/money"
          loading={loading}
        />
        <Stat
          icon={CheckCircle2}
          label="Tasks due today"
          value={dueTodayTasks.length}
          note={
            overdueTasks.length
              ? `${overdueTasks.length} overdue`
              : "Keep your focus"
          }
          noteTone={overdueTasks.length ? "negative" : "stat-note"}
          tone={overdueTasks.length ? "red" : "blue"}
          to="/app/tasks"
          loading={loading}
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <h2>Workspace overview</h2>
              <p>Project pipeline and financial snapshot</p>
            </div>
            <Link to="/app/projects">
              View projects <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="overview-metrics">
            <div>
              <small>Project pipeline</small>
              <strong>{data.projects.length}</strong>
              <span>total projects</span>
            </div>
            <div>
              <small>Clients</small>
              <strong>{data.clients.length}</strong>
              <span>relationships</span>
            </div>
            <div>
              <small>Transactions</small>
              <strong>{data.transactions.length}</strong>
              <span>records</span>
            </div>
          </div>
          <div className="mini-bars">
            {monthSeries.map((m) => (
              <div className="month-bars" key={m.label}>
                <i
                  className="bar-income"
                  style={{
                    height: `${Math.max(3, (m.income / maxMonth) * 100)}%`,
                  }}
                />
                <i
                  className="bar-expense"
                  style={{
                    height: `${Math.max(3, (m.expense / maxMonth) * 100)}%`,
                  }}
                />
                <small>{m.label}</small>
              </div>
            ))}
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-gold" /> Income
            </span>
            <span>
              <i className="legend-green" /> Expenses
            </span>
          </div>
        </section>
        <section className="panel focus-panel">
          <div className="panel-heading">
            <div>
              <h2>Daily focus</h2>
              <p>Overdue first, then today</p>
            </div>
            <Link to="/app/tasks">
              All tasks <ArrowUpRight size={14} />
            </Link>
          </div>
          {focusTasks.length ? (
            focusTasks.map((task) => (
              <div
                className={`focus-task ${task.focusStatus === "overdue" ? "is-overdue" : ""}`}
                key={task.id}
              >
                <span className="task-check" />
                <div>
                  <strong>{task.title}</strong>
                  <small>
                    {task.priority || "Normal"} priority ·{" "}
                    {task.focusStatus === "overdue"
                      ? daysLate(task.due_date)
                      : task.focusStatus === "today"
                        ? "Due today"
                        : `Due ${dateLabel(task.due_date)}`}
                  </small>
                </div>
                {task.focusStatus === "overdue" && (
                  <span className="overdue-badge">Overdue</span>
                )}
              </div>
            ))
          ) : (
            <div className="empty-inline">
              <CheckCircle2 size={22} />
              <span>No open tasks. Add a priority when you're ready.</span>
            </div>
          )}
        </section>
        <section className="panel goals-panel">
          <div className="panel-heading">
            <div>
              <h2>Active plans</h2>
              <p>Your personal milestones</p>
            </div>
            <Link to="/app/plans">
              All plans <ArrowUpRight size={14} />
            </Link>
          </div>
          {activePlans.length ? (
            activePlans.map((plan) => (
              <div className="goal-progress" key={plan.id}>
                <div>
                  <strong>{plan.title}</strong>
                  <span>{plan.progress}%</span>
                </div>
                <div className="progress-track">
                  <i style={{ width: `${plan.progress}%` }} />
                </div>
                <small>
                  {plan.milestoneCount} milestone
                  {plan.milestoneCount === 1 ? "" : "s"}
                  {plan.target_date
                    ? ` · Target ${dateLabel(plan.target_date)}`
                    : ""}
                </small>
              </div>
            ))
          ) : (
            <div className="empty-inline">
              <Map size={22} />
              <span>
                No plans yet. Create your first plan to track it here.
              </span>
            </div>
          )}
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Latest changes in your workspace</p>
            </div>
          </div>
          {activity.length ? (
            activity.map((item, index) => (
              <div className="focus-task" key={`${item.kind}-${index}`}>
                <span className="activity-dot" />
                <div>
                  <strong>{item.label}</strong>
                  <small>
                    {dateLabel(item.date)} · {item.kind}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-inline">
              <CheckCircle2 size={22} />
              <span>Your workspace activity will appear here.</span>
            </div>
          )}
        </section>
        <section className="panel birthdays-panel">
          <div className="panel-heading">
            <div>
              <h2>Birthdays this week</h2>
              <p>Client and personal reminders</p>
            </div>
            <Link to="/app/birthdays">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>
          {upcoming.length ? (
            upcoming.map((item) => (
              <div className="birthday-row" key={item.id}>
                <CalendarHeart size={18} />
                <div>
                  <strong>{item.name}</strong>
                  <small>{dateLabel(item.birth_date)}</small>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-inline">
              <CalendarHeart size={22} />
              <span>No birthdays in the next seven days.</span>
            </div>
          )}
        </section>
      </div>
      <div className="quick-actions">
        <Link to="/app/clients">
          <Plus size={16} /> Add client
        </Link>
        <Link to="/app/projects">
          <Plus size={16} /> New project
        </Link>
        <Link to="/app/money">
          <Plus size={16} /> Record money
        </Link>
        <Link to="/app/plans">
          <Plus size={16} /> Add plan
        </Link>
      </div>
    </div>
  );
}
