export default function Field({ field, value, onChange, options = [] }) {
  const common = { id: field.name, name: field.name, value: value ?? "", onChange: e => onChange(field.name, e.target.value), required: field.required };
  return <label className={`form-field ${field.full ? "field-full" : ""}`}>
    <span>{field.label}{field.required ? " *" : ""}</span>
    {field.type === "textarea" ? <textarea {...common} rows={3} placeholder={field.placeholder || ""} />
      : field.type === "select" ? <select {...common}><option value="">Select {field.label.toLowerCase()}</option>{(field.options || options).map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
      : <input {...common} type={field.type || "text"} step={field.step} min={field.min} placeholder={field.placeholder || ""} />}
  </label>;
}
