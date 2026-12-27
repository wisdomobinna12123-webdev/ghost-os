import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  MessageCircle,
  FileText,
  Download,
  LoaderCircle,
  Check,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../supabaseClient.js";
import { deleteRow, listRows, saveRow } from "../lib/data.js";
import {
  money,
  dateLabel,
  whatsappUrl,
  todayISO,
  convertFromNGN,
  convertToNGN,
} from "../lib/format.js";
import Modal from "../components/Modal.jsx";
import Field from "../components/Field.jsx";
import { useToast } from "../components/Toast.jsx";
import { useConfirm } from "../components/Confirm.jsx";
import { jsPDF } from "jspdf";
import "../styles/pages.css";

const configs = {
  clients: {
    title: "Clients",
    subtitle: "Manage relationships, requests and client communication.",
    table: "clients",
    singular: "client",
    search: "name,business_name,email",
    fields: [
      { name: "name", label: "Full name", required: true },
      { name: "business_name", label: "Business name" },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "whatsapp", label: "WhatsApp", type: "tel" },
      { name: "email", label: "Email", type: "email" },
      { name: "birthday", label: "Birthday", type: "date" },
      { name: "need", label: "What they need", type: "textarea", full: true },
      {
        name: "source",
        label: "How you met",
        type: "select",
        options: ["Referral", "WhatsApp", "Instagram", "Other"],
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: ["New", "Talking", "In Progress", "Done", "Ghosted"],
      },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    columns: [
      ["name", "Client"],
      ["business_name", "Business"],
      ["email", "Email"],
      ["status", "Status"],
    ],
  },
  projects: {
    title: "Projects",
    subtitle: "Track delivery, deadlines, progress and client balances.",
    table: "projects",
    singular: "project",
    search: "title,type,status",
    fields: [
      { name: "title", label: "Project title", required: true },
      {
        name: "client_id",
        label: "Client",
        type: "select",
        options: [],
        relation: "clients",
      },
      {
        name: "type",
        label: "Project type",
        type: "select",
        options: [
          "Business Website",
          "E-commerce",
          "Portfolio",
          "Web App",
          "Mobile App",
        ],
      },
      { name: "price", label: "Project price", type: "number", step: "0.01" },
      {
        name: "paid_amount",
        label: "Paid amount",
        type: "number",
        step: "0.01",
      },
      { name: "deadline", label: "Deadline", type: "date" },
      {
        name: "progress",
        label: "Progress %",
        type: "number",
        min: 0,
        step: 1,
      },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: [
          "Not Started",
          "Designing",
          "Building",
          "Review",
          "Delivered",
        ],
      },
      {
        name: "requirements",
        label: "Requirements",
        type: "textarea",
        full: true,
      },
      { name: "live_url", label: "Live URL", type: "url" },
      { name: "github_url", label: "GitHub URL", type: "url" },
      { name: "figma_url", label: "Figma URL", type: "url" },
    ],
    columns: [
      ["title", "Project"],
      ["type", "Type"],
      ["status", "Status"],
      ["deadline", "Deadline"],
      ["balance", "Balance"],
    ],
  },
  money: {
    title: "Money",
    subtitle: "Track cash flow, client payments, expenses and savings.",
    table: "transactions",
    singular: "transaction",
    search: "note,category",
    fields: [
      { name: "date", label: "Date", type: "date", required: true },
      {
        name: "type",
        label: "Type",
        type: "select",
        options: ["income", "expense"],
        required: true,
      },
      {
        name: "category",
        label: "Category",
        type: "select",
        options: [
          "Client Payment",
          "Data",
          "Laptop Savings",
          "Family Support",
          "Transport",
          "Tools",
          "Other",
        ],
      },
      {
        name: "amount",
        label: "Amount",
        type: "number",
        step: "0.01",
        required: true,
      },
      {
        name: "client_id",
        label: "Linked client",
        type: "select",
        options: [],
        relation: "clients",
      },
      {
        name: "project_id",
        label: "Linked project",
        type: "select",
        options: [],
        relation: "projects",
      },
      { name: "note", label: "Note", type: "textarea", full: true },
    ],
    columns: [
      ["date", "Date"],
      ["type", "Type"],
      ["category", "Category"],
      ["amount", "Amount"],
    ],
  },
  tasks: {
    title: "Tasks",
    subtitle: "Protect your focus and keep project delivery moving.",
    table: "tasks",
    singular: "task",
    search: "title,description",
    fields: [
      { name: "title", label: "Task title", required: true },
      { name: "due_date", label: "Due date", type: "date" },
      {
        name: "priority",
        label: "Priority",
        type: "select",
        options: ["High", "Medium", "Low"],
      },
      {
        name: "client_id",
        label: "Linked client",
        type: "select",
        options: [],
        relation: "clients",
      },
      {
        name: "project_id",
        label: "Linked project",
        type: "select",
        options: [],
        relation: "projects",
      },
      {
        name: "completed",
        label: "Completed",
        type: "select",
        options: [
          { value: "false", label: "Not completed" },
          { value: "true", label: "Completed" },
        ],
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        full: true,
      },
    ],
    columns: [
      ["title", "Task"],
      ["due_date", "Due date"],
      ["priority", "Priority"],
      ["completed", "Status"],
    ],
  },
  portfolio: {
    title: "Portfolio",
    subtitle: "Manage the public work visitors can see.",
    table: "portfolio_entries",
    singular: "portfolio entry",
    search: "title,description,tech_used",
    fields: [
      { name: "title", label: "Project title", required: true },
      { name: "live_url", label: "Live URL", type: "url" },
      { name: "github_url", label: "GitHub URL", type: "url" },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        full: true,
      },
      {
        name: "tech_used",
        label: "Technologies (comma separated)",
        type: "textarea",
        full: true,
      },
      {
        name: "testimonial",
        label: "Client testimonial",
        type: "textarea",
        full: true,
      },
      { name: "image_path", label: "Screenshot storage path" },
      {
        name: "published",
        label: "Visibility",
        type: "select",
        options: [
          { value: "true", label: "Published" },
          { value: "false", label: "Draft" },
        ],
      },
    ],
    columns: [
      ["title", "Project"],
      ["live_url", "Live link"],
      ["published", "Visibility"],
      ["created_at", "Added"],
    ],
  },
  goals: {
    title: "Goals & Canada Plan",
    subtitle: "Turn long-term ambitions into measurable milestones.",
    table: "goals",
    singular: "goal",
    search: "title,description",
    fields: [
      { name: "title", label: "Goal title", required: true },
      { name: "target_value", label: "Target", type: "number", step: "0.01" },
      {
        name: "current_value",
        label: "Current progress",
        type: "number",
        step: "0.01",
      },
      { name: "unit", label: "Unit (₦, %, IELTS band, etc.)" },
      { name: "deadline", label: "Deadline", type: "date" },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        full: true,
      },
    ],
    columns: [
      ["title", "Goal"],
      ["current_value", "Current"],
      ["target_value", "Target"],
      ["deadline", "Deadline"],
    ],
  },
  notes: {
    title: "Notes & Ideas",
    subtitle: "Capture ideas, decisions and messages before they disappear.",
    table: "notes",
    singular: "note",
    search: "title,content",
    fields: [
      { name: "title", label: "Title", required: true },
      {
        name: "category",
        label: "Category",
        type: "select",
        options: ["Idea", "Business", "Client", "Personal", "Other"],
      },
      {
        name: "pinned",
        label: "Pinned",
        type: "select",
        options: [
          { value: "true", label: "Pinned" },
          { value: "false", label: "Not pinned" },
        ],
      },
      { name: "content", label: "Note", type: "textarea", full: true },
    ],
    columns: [
      ["title", "Title"],
      ["category", "Category"],
      ["pinned", "Pinned"],
      ["created_at", "Created"],
    ],
  },
  birthdays: {
    title: "Birthdays",
    subtitle: "Remember important dates for clients and personal contacts.",
    table: "birthdays",
    singular: "birthday",
    search: "name,phone,relationship",
    fields: [
      { name: "name", label: "Name", required: true },
      {
        name: "relationship",
        label: "Relationship",
        type: "select",
        options: ["Client", "Personal", "Family", "Friend", "Other"],
      },
      { name: "phone", label: "WhatsApp / phone", type: "tel" },
      { name: "birth_date", label: "Birth date", type: "date", required: true },
      { name: "notes", label: "Notes", type: "textarea", full: true },
    ],
    columns: [
      ["name", "Name"],
      ["relationship", "Relationship"],
      ["birth_date", "Birthday"],
      ["phone", "Phone"],
    ],
  },
};

const emptyForm = (fields) =>
  Object.fromEntries(
    fields.map((f) => [
      f.name,
      f.name === "date"
        ? todayISO()
        : f.name === "progress" || f.name === "paid_amount"
          ? 0
          : ["completed", "pinned", "published"].includes(f.name)
            ? "false"
            : "",
    ]),
  );

export default function WorkspacePage({ module }) {
  const config = configs[module];
  const { user, profile } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [relations, setRelations] = useState({ clients: [], projects: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm(config.fields));
  const [imageBusy, setImageBusy] = useState(false);
  const displayCurrency = profile?.currency || "NGN";
  const moneyFields =
    module === "projects"
      ? ["price", "paid_amount"]
      : module === "money"
        ? ["amount"]
        : [];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(
        await listRows(config.table, {
          order: module === "tasks" ? "due_date" : "created_at",
        }),
      );
      if (config.fields.some((f) => f.relation)) {
        const [clients, projects] = await Promise.all([
          listRows("clients", { order: "name" }),
          listRows("projects", { order: "title" }),
        ]);
        setRelations({ clients, projects });
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [config.table, module]); // eslint-disable-line
  useEffect(() => {
    load();
  }, [load, user?.id]);

  const visible = useMemo(
    () =>
      rows.filter((row) => {
        const q = query.toLowerCase();
        const matches =
          !q ||
          config.search.split(",").some((k) =>
            String(row[k] ?? "")
              .toLowerCase()
              .includes(q),
          );
        const status =
          module === "tasks"
            ? row.completed
              ? "Completed"
              : "Open"
            : row.status;
        return matches && (filter === "All" || status === filter);
      }),
    [rows, query, filter, config.search, module],
  );

  const startAdd = () => {
    setEditing(null);
    setForm(emptyForm(config.fields));
    setModal(true);
  };
  const startEdit = (row) => {
    setEditing(row);
    const next = {
      ...emptyForm(config.fields),
      ...row,
      completed: String(!!row.completed),
      pinned: String(!!row.pinned),
      published: String(!!row.published),
    };
    moneyFields.forEach((k) => {
      next[k] =
        row[k] == null
          ? ""
          : Math.round(convertFromNGN(row[k], displayCurrency) * 100) / 100;
    });
    setForm(next);
    setModal(true);
  };
  const update = (name, value) => setForm((v) => ({ ...v, [name]: value }));

  async function uploadPortfolioImage(file) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a PNG, JPG or WEBP image under 5MB.");
      return;
    }
    setImageBusy(true);
    try {
      const ext = file.name.split(".").pop().toLowerCase();
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: up } = await supabase.storage
        .from("portfolio-assets")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (up) throw up;
      update("image_path", path);
      toast.success("Screenshot uploaded.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setImageBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { user_id: user.id };
      config.fields.forEach((f) => {
        payload[f.name] = form[f.name];
      });
      config.fields.forEach((f) => {
        if (f.type === "number")
          payload[f.name] =
            payload[f.name] === "" ? 0 : Number(payload[f.name]);
        if (f.type === "date" && payload[f.name] === "") payload[f.name] = null;
      });
      ["client_id", "project_id"].forEach((k) => {
        if (payload[k] === "") payload[k] = null;
      });
      ["completed", "pinned", "published"].forEach((k) => {
        if (k in payload)
          payload[k] = payload[k] === "true" || payload[k] === true;
      });
      moneyFields.forEach((k) => {
        payload[k] =
          Math.round(convertToNGN(payload[k], displayCurrency) * 100) / 100;
      });
      if (module === "projects" && payload.status === "Delivered")
        payload.progress = 100;
      const saved = await saveRow(config.table, payload, editing?.id);
      if (module === "projects" && payload.status === "Delivered") {
        const { data: existing } = await supabase
          .from("portfolio_entries")
          .select("id")
          .eq("project_id", saved.id)
          .maybeSingle();
        if (!existing)
          await supabase.from("portfolio_entries").insert({
            user_id: user.id,
            project_id: saved.id,
            title: saved.title,
            live_url: saved.live_url || null,
            github_url: saved.github_url || null,
            published: false,
            description: "Add a project description and publish when ready.",
          });
      }
      setModal(false);
      await load();
      toast.success(
        `${config.singular[0].toUpperCase() + config.singular.slice(1)} ${editing ? "updated" : "added"}.`,
      );
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(row) {
    const ok = await confirm({
      title: `Delete this ${config.singular}?`,
      message: "This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteRow(config.table, row.id);
      await load();
      toast.success("Deleted.");
    } catch (e) {
      toast.error(e.message);
    }
  }

  function cellValue(row, key) {
    if (key === "amount" || key === "price" || key === "paid_amount")
      return money(row[key], displayCurrency);
    if (key === "balance")
      return money(
        Number(row.price || 0) - Number(row.paid_amount || 0),
        displayCurrency,
      );
    if (
      ["created_at", "date", "deadline", "due_date", "birth_date"].includes(key)
    )
      return dateLabel(row[key]);
    if (["completed", "pinned", "published"].includes(key))
      return row[key] ? "Yes" : "No";
    return row[key] || "—";
  }

  function birthdayAction(row) {
    const url = whatsappUrl(
      row.phone,
      `Happy birthday ${row.name}! Wishing you a wonderful year ahead, filled with good health, success and happiness. Best wishes from ${profile?.full_name || "your contact"}.`,
    );
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else toast.error("Add a phone number with country code to use WhatsApp.");
  }

  function invoice(row) {
    const doc = new jsPDF();
    const brand = profile?.full_name || "GHOST-OS Workspace";
    doc.setFillColor(10, 10, 15);
    doc.rect(0, 0, 210, 45, "F");
    doc.setTextColor(212, 175, 55);
    doc.setFontSize(20);
    doc.text("INVOICE", 15, 20);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text(brand, 15, 32);
    doc.setTextColor(30, 30, 35);
    doc.setFontSize(12);
    doc.text(`Project: ${row.title}`, 15, 65);
    doc.text(`Client: ${row.client_name || "Client"}`, 15, 78);
    doc.text(`Invoice date: ${new Date().toLocaleDateString()}`, 15, 91);
    doc.text(`Project price: ${money(row.price, displayCurrency)}`, 15, 118);
    doc.text(`Paid: ${money(row.paid_amount, displayCurrency)}`, 15, 132);
    doc.setFontSize(15);
    doc.text(
      `Balance due: ${money(Number(row.price || 0) - Number(row.paid_amount || 0), displayCurrency)}`,
      15,
      155,
    );
    doc.setFontSize(9);
    doc.text("Thank you for your business.", 15, 185);
    doc.save(
      `ghost-os-invoice-${row.title?.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "project"}.pdf`,
    );
    toast.success("Invoice downloaded.");
  }

  const filterOptions =
    module === "clients"
      ? ["New", "Talking", "In Progress", "Done", "Ghosted"]
      : module === "projects"
        ? ["Not Started", "Designing", "Building", "Review", "Delivered"]
        : module === "tasks"
          ? ["Open", "Completed"]
          : [];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">WORKSPACE MODULE</span>
          <h1>{config.title}</h1>
          <p>{config.subtitle}</p>
        </div>
        <button className="button button-primary" onClick={startAdd}>
          <Plus size={17} /> Add {config.singular}
        </button>
      </div>
      <section className="panel data-panel">
        <div className="data-toolbar">
          <label className="table-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}...`}
            />
          </label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            {filterOptions.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <span className="result-count">{visible.length} records</span>
        </div>
        {loading ? (
          <div className="table-loading">
            <LoaderCircle className="spin" /> Loading{" "}
            {config.title.toLowerCase()}...
          </div>
        ) : visible.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FileText size={24} />
            </div>
            <h3>{query ? "No matching records" : "Nothing here yet"}</h3>
            <p>
              {query
                ? "Try another search term."
                : `Create your first ${config.singular} to start building your workspace.`}
            </p>
            {!query && (
              <button className="button button-primary" onClick={startAdd}>
                <Plus size={16} /> Add {config.singular}
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {config.columns.map(([k, l]) => (
                    <th key={k}>{l}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id}>
                    {config.columns.map(([key]) => (
                      <td key={key}>
                        {key === "status" || key === "priority" ? (
                          <span
                            className={`status-pill ${String(row[key] || "")
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {cellValue(row, key)}
                          </span>
                        ) : key === "title" && module === "projects" ? (
                          <strong>{cellValue(row, key)}</strong>
                        ) : (
                          cellValue(row, key)
                        )}
                      </td>
                    ))}
                    <td>
                      <div className="row-actions">
                        {module === "birthdays" && (
                          <button
                            className="icon-button"
                            title="Send birthday message"
                            onClick={() => birthdayAction(row)}
                          >
                            <MessageCircle size={16} />
                          </button>
                        )}
                        {module === "projects" && (
                          <button
                            className="icon-button"
                            title="Generate invoice"
                            onClick={() => invoice(row)}
                          >
                            <Download size={16} />
                          </button>
                        )}
                        {module === "clients" && row.whatsapp && (
                          <button
                            className="icon-button"
                            title="WhatsApp client"
                            onClick={() => {
                              const u = whatsappUrl(
                                row.whatsapp,
                                `Hello ${row.name}, I hope you're doing well. I'm following up regarding your project. Please let me know a convenient time to discuss the next steps.`,
                              );
                              if (u)
                                window.open(u, "_blank", "noopener,noreferrer");
                            }}
                          >
                            <MessageCircle size={16} />
                          </button>
                        )}
                        <button
                          className="icon-button"
                          title="Edit"
                          onClick={() => startEdit(row)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="icon-button danger-icon"
                          title="Delete"
                          onClick={() => remove(row)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {module === "projects" && (
        <div className="module-tip">
          Amounts are entered in {displayCurrency} and stored in NGN. Mark a
          project Delivered to create a private portfolio draft.
        </div>
      )}
      {module === "portfolio" && (
        <div className="module-tip">
          Only entries marked Published appear on your public profile. Private
          client and finance records are never included.
        </div>
      )}
      {modal && (
        <Modal
          title={`${editing ? "Edit" : "Add"} ${config.singular}`}
          onClose={() => setModal(false)}
          wide
        >
          <form className="record-form" onSubmit={submit}>
            {module === "portfolio" && (
              <label className="form-field field-full">
                <span>Project screenshot (PNG, JPG or WEBP · max 5MB)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={imageBusy}
                  onChange={(e) => uploadPortfolioImage(e.target.files?.[0])}
                />
                {imageBusy && <small>Uploading image…</small>}
                {form.image_path && (
                  <small className="positive">
                    Image uploaded: {form.image_path.split("/").pop()}
                  </small>
                )}
              </label>
            )}
            {config.fields
              .filter((f) => f.name !== "image_path")
              .map((field) => {
                let options = field.options || [];
                if (field.relation === "clients")
                  options = relations.clients.map((r) => ({
                    value: r.id,
                    label: r.business_name || r.name,
                  }));
                if (field.relation === "projects")
                  options = relations.projects.map((r) => ({
                    value: r.id,
                    label: r.title,
                  }));
                const label = moneyFields.includes(field.name)
                  ? `${field.label} (${displayCurrency})`
                  : field.label;
                return (
                  <Field
                    key={field.name}
                    field={{ ...field, label }}
                    value={form[field.name]}
                    onChange={update}
                    options={options}
                  />
                );
              })}
            {module === "projects" && (
              <div className="field-full derived-balance">
                Calculated balance:{" "}
                <strong>
                  {money(
                    convertToNGN(
                      Number(form.price || 0) - Number(form.paid_amount || 0),
                      displayCurrency,
                    ),
                    displayCurrency,
                  )}
                </strong>
              </div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>
              <button className="button button-primary" disabled={busy}>
                {busy ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <Check size={16} />
                )}{" "}
                Save {config.singular}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}