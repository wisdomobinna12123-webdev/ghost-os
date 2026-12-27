import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./styles/variables.css";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

/* Update checker */
if (import.meta.env.PROD) {
  let shown = false;
  async function checkForUpdate() {
    if (shown) return;
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.buildId && data.buildId !== __BUILD_ID__) {
        shown = true;
        window.dispatchEvent(new CustomEvent("ghost-update-available"));
        showUpdateBanner();
      }
    } catch {}
  }
  function showUpdateBanner() {
    const bar = document.createElement("div");
    bar.setAttribute("role", "alert");
    bar.style.cssText =
      "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;background:#12121a;color:#fff;border:1px solid rgba(37,99,235,.5);box-shadow:0 16px 40px rgba(0,0,0,.45);font:500 13px Inter,sans-serif;max-width:calc(100vw - 24px)";
    bar.innerHTML = `<span>New update available</span>
      <button id="ghost-update-btn" style="border:0;border-radius:8px;padding:8px 12px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer">Update now</button>
      <button id="ghost-update-close" aria-label="Dismiss" style="border:0;background:transparent;color:#9ca3af;cursor:pointer;font-size:16px">×</button>`;
    document.body.appendChild(bar);
    bar.querySelector("#ghost-update-btn").onclick = () =>
      window.location.reload();
    bar.querySelector("#ghost-update-close").onclick = () => bar.remove();
  }
  setInterval(checkForUpdate, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkForUpdate();
  });
}
