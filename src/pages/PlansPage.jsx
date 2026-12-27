import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  LoaderCircle,
  Check,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../supabaseClient.js";
import Modal from "../components/Modal.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import "../styles/pages.css";

const emptyPlan = {
  title: "",
  description: "",
  target_date: "",
  status: "Active",
};
const emptyGoal = {
  title: "",
  target_value: "",
  current_value: "",
  unit: "",
  deadline: "",
  description: "",
};

export default function PlansPage() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [plans, setPlans] = useState([]);
  const [goals, setGoals] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [planModal, setPlanModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [goalForm, setGoalForm] = useState(emptyGoal);

  const load = useCallback(async () => {
    setLoading(true);
    const [p, g] = await Promise.all([
      supabase
        .from("plans")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);
    if (p.error) toast.error(p.error.message);
    else setPlans(p.data || []);
    if (!g.error) setGoals(g.data || []);
    setLoading(false);
  }, []); // eslint-disable-line

  useEffect(() => {
    load();
  }, [load, user?.id]);

  const planGoals = (planId) => goals.filter((g) => g.plan_id === planId);
  const progress = (planId) => {
    const list = planGoals(planId).filter((g) => Number(g.target_value) > 0);
    if (!list.length) return 0;
    const avg =
      list.reduce(
        (sum, g) =>
          sum +
          Math.min(
            100,
            (Number(g.current_value || 0) / Number(g.target_value)) * 100,
          ),
        0,
      ) / list.length;
    return Math.round(avg);
  };

  async function savePlan(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...planForm,
      target_date: planForm.target_date || null,
      user_id: user.id,
    };
    const { error } = editingPlan
      ? await supabase.from("plans").update(payload).eq("id", editingPlan.id)
      : await supabase.from("plans").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    setPlanModal(false);
    toast.success(editingPlan ? "Plan updated." : "Plan created.");
    load();
  }

  async function saveGoal(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...goalForm,
      target_value: Number(goalForm.target_value || 0),
      current_value: Number(goalForm.current_value || 0),
      deadline: goalForm.deadline || null,
      plan_id: selected.id,
      user_id: user.id,
    };
    const { error } = editingGoal
      ? await supabase.from("goals").update(payload).eq("id", editingGoal.id)
      : await supabase.from("goals").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    setGoalModal(false);
    toast.success(editingGoal ? "Milestone updated." : "Milestone added.");
    load();
  }

  async function remove(table, id, label) {
    const ok = await confirm({
      title: `Delete this ${label}?`,
      message: "This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return toast.error(error.message);
    if (table === "plans") setSelected(null);
    toast.success(`${label[0].toUpperCase() + label.slice(1)} deleted.`);
    load();
  }

  const field = (label, value, onChange, props = {}) => (
    <label className="form-field">
      <span>{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </label>
  );

  if (selected) {
    const list = planGoals(selected.id);
    return (
      <div className="page-stack">
        <div className="page-heading">
          <div>
            <button
              className="button button-secondary"
              onClick={() => setSelected(null)}
            >
              <ArrowLeft size={16} /> All plans
            </button>
            <h1 style={{ marginTop: 12 }}>{selected.title}</h1>
            <p>{selected.description || "No description yet."}</p>
            <p>
              <strong>{progress(selected.id)}% complete</strong>
              {selected.target_date
                ? ` · Target ${selected.target_date}`
                : ""}{" "}
              · {selected.status}
            </p>
          </div>
          <button
            className="button button-primary"
            onClick={() => {
              setEditingGoal(null);
              setGoalForm(emptyGoal);
              setGoalModal(true);
            }}
          >
            <Plus size={17} /> Add milestone
          </button>
        </div>
        <section className="panel data-panel" style={{ padding: 20 }}>
          {list.length === 0 ? (
            <p>No milestones yet. Add your first one.</p>
          ) : (
            list.map((g) => {
              const pct =
                Number(g.target_value) > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (Number(g.current_value || 0) /
                          Number(g.target_value)) *
                          100,
                      ),
                    )
                  : 0;
              return (
                <div key={g.id} style={{ marginBottom: 18 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <strong>{g.title}</strong>
                    <span>
                      {g.current_value || 0} / {g.target_value || 0} {g.unit} ·{" "}
                      {pct}%
                    </span>
                  </div>
                  {g.description && <p>{g.description}</p>}
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: "rgba(127,127,127,.25)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: "#2b60ff",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button
                      className="icon-button"
                      onClick={() => {
                        setEditingGoal(g);
                        setGoalForm({
                          ...emptyGoal,
                          ...g,
                          target_date: undefined,
                        });
                        setGoalModal(true);
                      }}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="icon-button danger-icon"
                      onClick={() => remove("goals", g.id, "milestone")}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
        {goalModal && (
          <Modal
            title={`${editingGoal ? "Edit" : "Add"} milestone`}
            onClose={() => setGoalModal(false)}
            wide
          >
            <form className="record-form" onSubmit={saveGoal}>
              {field(
                "Milestone title",
                goalForm.title,
                (v) => setGoalForm({ ...goalForm, title: v }),
                { required: true },
              )}
              {field("Unit (₦, %, IELTS band, etc.)", goalForm.unit, (v) =>
                setGoalForm({ ...goalForm, unit: v }),
              )}
              {field(
                "Target",
                goalForm.target_value,
                (v) => setGoalForm({ ...goalForm, target_value: v }),
                { type: "number", step: "0.01" },
              )}
              {field(
                "Current progress",
                goalForm.current_value,
                (v) => setGoalForm({ ...goalForm, current_value: v }),
                { type: "number", step: "0.01" },
              )}
              {field(
                "Deadline",
                goalForm.deadline || "",
                (v) => setGoalForm({ ...goalForm, deadline: v }),
                { type: "date" },
              )}
              <label className="form-field field-full">
                <span>Description</span>
                <textarea
                  value={goalForm.description || ""}
                  onChange={(e) =>
                    setGoalForm({ ...goalForm, description: e.target.value })
                  }
                />
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setGoalModal(false)}
                >
                  Cancel
                </button>
                <button className="button button-primary" disabled={busy}>
                  {busy ? (
                    <LoaderCircle size={16} className="spin" />
                  ) : (
                    <Check size={16} />
                  )}{" "}
                  Save milestone
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PERSONAL</span>
          <h1>Plans</h1>
          <p>
            Create a plan, break it into milestones, and track your progress.
          </p>
        </div>
        <button
          className="button button-primary"
          onClick={() => {
            setEditingPlan(null);
            setPlanForm(emptyPlan);
            setPlanModal(true);
          }}
        >
          <Plus size={17} /> Add plan
        </button>
      </div>
      {loading ? (
        <div className="table-loading">
          <LoaderCircle className="spin" /> Loading plans...
        </div>
      ) : plans.length === 0 ? (
        <section className="panel data-panel" style={{ padding: 24 }}>
          <h3>No plans yet</h3>
          <p>
            Create your first plan, for example Canada, a new laptop, or growing
            your business.
          </p>
        </section>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
            gap: 16,
          }}
        >
          {plans.map((plan) => (
            <section
              key={plan.id}
              className="panel"
              style={{ padding: 20, cursor: "pointer" }}
              onClick={() => setSelected(plan)}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{plan.title}</strong>
                <span>{progress(plan.id)}%</span>
              </div>
              <p>{plan.description || "No description yet."}</p>
              <div
                style={{
                  height: 10,
                  borderRadius: 999,
                  background: "rgba(127,127,127,.25)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progress(plan.id)}%`,
                    height: "100%",
                    background: "#2b60ff",
                  }}
                />
              </div>
              <p>
                {planGoals(plan.id).length} milestones
                {plan.target_date ? ` · Target ${plan.target_date}` : ""} ·{" "}
                {plan.status}
              </p>
              <div
                style={{ display: "flex", gap: 8 }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="icon-button"
                  onClick={() => {
                    setEditingPlan(plan);
                    setPlanForm({ ...emptyPlan, ...plan });
                    setPlanModal(true);
                  }}
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="icon-button danger-icon"
                  onClick={() => remove("plans", plan.id, "plan")}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
      {planModal && (
        <Modal
          title={`${editingPlan ? "Edit" : "Add"} plan`}
          onClose={() => setPlanModal(false)}
          wide
        >
          <form className="record-form" onSubmit={savePlan}>
            {field(
              "Plan title",
              planForm.title,
              (v) => setPlanForm({ ...planForm, title: v }),
              { required: true, placeholder: "e.g. Canada Plan" },
            )}
            {field(
              "Target date",
              planForm.target_date || "",
              (v) => setPlanForm({ ...planForm, target_date: v }),
              { type: "date" },
            )}
            <label className="form-field">
              <span>Status</span>
              <select
                value={planForm.status}
                onChange={(e) =>
                  setPlanForm({ ...planForm, status: e.target.value })
                }
              >
                <option>Active</option>
                <option>Paused</option>
                <option>Completed</option>
              </select>
            </label>
            <label className="form-field field-full">
              <span>Description</span>
              <textarea
                value={planForm.description || ""}
                onChange={(e) =>
                  setPlanForm({ ...planForm, description: e.target.value })
                }
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setPlanModal(false)}
              >
                Cancel
              </button>
              <button className="button button-primary" disabled={busy}>
                {busy ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <Check size={16} />
                )}{" "}
                Save plan
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}