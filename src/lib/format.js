export function money(value, currency = "NGN") {
  const code = currency === "₦" ? "NGN" : currency === "$" ? "USD" : currency === "CAD" ? "CAD" : currency;
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString()}`;
  }
}

export function dateLabel(value) {
  if (!value) return "—";
  return new Date(`${value}`.length === 10 ? `${value}T12:00:00` : value)
    .toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
}

export function percent(current, target) {
  if (!Number(target)) return 0;
  return Math.min(100, Math.max(0, Math.round((Number(current || 0) / Number(target)) * 100)));
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export function whatsappUrl(phone, message) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
}
