import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertTriangle } from "lucide-react";

const ConfirmContext = createContext(null);
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const [typed, setTyped] = useState("");
  const resolver = useRef(null);

  const confirm = useCallback((options = {}) => {
    setTyped("");
    setState({
      title: options.title || "Are you sure?",
      message: options.message || "",
      confirmLabel: options.confirmLabel || "Confirm",
      cancelLabel: options.cancelLabel || "Cancel",
      danger: !!options.danger,
      requireText: options.requireText || "",
    });
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((result) => {
    setState(null);
    resolver.current?.(result);
    resolver.current = null;
  }, []);

  const canConfirm = !state?.requireText || typed === state.requireText;

  useEffect(() => {
    if (!state) return;
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter" && canConfirm && !state.requireText) close(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, canConfirm, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="confirm-backdrop" onClick={() => close(false)}>
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`confirm-icon ${state.danger ? "danger" : ""}`}>
              <AlertTriangle size={20} />
            </div>
            <h3>{state.title}</h3>
            {state.message && <p>{state.message}</p>}
            {state.requireText && (
              <label className="form-field confirm-type">
                <span>Type {state.requireText} to confirm</span>
                <input
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && canConfirm && close(true)
                  }
                  placeholder={state.requireText}
                />
              </label>
            )}
            <div className="confirm-actions">
              <button
                className="button button-secondary"
                onClick={() => close(false)}
              >
                {state.cancelLabel}
              </button>
              <button
                className={`button ${state.danger ? "button-danger" : "button-primary"}`}
                disabled={!canConfirm}
                autoFocus={!state.requireText}
                onClick={() => close(true)}
              >
                {state.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
