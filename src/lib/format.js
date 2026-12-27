const FALLBACK_RATES = {
  NGN: 1,
  USD: 0.00066,
  GBP: 0.00052,
  EUR: 0.00061,
  CAD: 0.00092,
  AUD: 0.001,
  GHS: 0.0098,
  KES: 0.085,
  ZAR: 0.012,
};
let rates = { ...FALLBACK_RATES };
try {
  const c = JSON.parse(localStorage.getItem("ghost-rates") || "null");
  if (c?.rates) rates = { ...FALLBACK_RATES, ...c.rates };
} catch {}
async function refreshRates() {
  try {
    const c = JSON.parse(localStorage.getItem("ghost-rates") || "null");
    if (c && Date.now() - c.at < 12 * 60 * 60 * 1000) return;
    const r = await fetch("https://open.er-api.com/v6/latest/NGN");
    if (!r.ok) return;
    const d = await r.json();
    if (d?.rates) {
      rates = { ...FALLBACK_RATES, ...d.rates };
      localStorage.setItem(
        "ghost-rates",
        JSON.stringify({ at: Date.now(), rates: d.rates }),
      );
      window.dispatchEvent(new CustomEvent("ghost-rates-updated"));
    }
  } catch {}
}
if (typeof window !== "undefined") refreshRates();
function normalizeCurrency(c) {
  return c === "₦" ? "NGN" : c === "$" ? "USD" : c || "NGN";
}
export function convertFromNGN(v, c = "NGN") {
  return Number(v || 0) * (rates[normalizeCurrency(c)] ?? 1);
}
export function convertToNGN(v, c = "NGN") {
  const r = rates[normalizeCurrency(c)] ?? 1;
  return r ? Number(v || 0) / r : Number(v || 0);
}
export function money(v, c = "NGN") {
  const code = normalizeCurrency(c);
  const n = convertFromNGN(v, code);
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: code,
      maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0,
    }).format(n);
  } catch {
    return `${c} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
}
export function dateLabel(v) {
  if (!v) return "—";
  return new Date(
    `${v}`.length === 10 ? `${v}T12:00:00` : v,
  ).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function percent(c, t) {
  if (!Number(t)) return 0;
  return Math.min(
    100,
    Math.max(0, Math.round((Number(c || 0) / Number(t)) * 100)),
  );
}
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
export function whatsappUrl(p, m) {
  const d = String(p || "").replace(/[^\d]/g, "");
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(m)}` : null;
}
