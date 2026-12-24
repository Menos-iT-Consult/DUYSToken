"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Toast = { id: number; type: "success" | "error" | "info"; message: string };
type ToastContextValue = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue>({
  success: () => undefined,
  error: () => undefined,
  info: () => undefined
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  function push(type: Toast["type"], message: string) {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, type, message }].slice(-4));
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4200);
  }

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<{ type: Toast["type"]; message: string }>).detail;
      if (detail?.message) push(detail.type, detail.message);
    }
    window.addEventListener("duys:toast", onToast);
    return () => window.removeEventListener("duys:toast", onToast);
  }, []);

  return (
    <ToastContext.Provider value={{
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message)
    }}>
      {children}
      <div className="toast-region" aria-live="polite" aria-label="Notifications">
        {toasts.map((toast) => (
          <div className={`toast toast-${toast.type}`} key={toast.id} role={toast.type === "error" ? "alert" : "status"}>
            <span>{toast.type === "success" ? "OK" : toast.type === "error" ? "!" : "i"}</span>
            <p>{toast.message}</p>
            <button type="button" aria-label="Dismiss notification" onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function dispatchToast(type: Toast["type"], message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("duys:toast", { detail: { type, message } }));
  }
}
