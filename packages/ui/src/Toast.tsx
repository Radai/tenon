import { createContext, useCallback, useContext, useState, useEffect, useRef } from "react";

export type ToastType = "info" | "success" | "warning" | "error";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
  accentColor?: string;
}

interface ToastContextValue {
  addToast: (message: string, type?: ToastType, duration?: number, accentColor?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ addToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

let nextId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType = "info", duration = 2000, accentColor?: string) => {
    const id = String(++nextId);
    setToasts((prev) => [...prev, { id, message, type, duration, accentColor }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      <style dangerouslySetInnerHTML={{ __html: `@keyframes toast-progress { from { width: 100%; } to { width: 0%; } }` }} />
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

const TYPE_COLORS: Record<ToastType, { border: string; icon: string; iconColor: string }> = {
  info: { border: "#3b82f6", icon: "ℹ", iconColor: "#60a5fa" },
  success: { border: "#22c55e", icon: "✓", iconColor: "#4ade80" },
  warning: { border: "#eab308", icon: "⚠", iconColor: "#facc15" },
  error: { border: "#ef4444", icon: "✕", iconColor: "#f87171" },
};

function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;

  return (
    <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 99999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const [exiting, setExiting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    timerRef.current = setTimeout(() => setExiting(true), toast.duration);
    return () => clearTimeout(timerRef.current);
  }, [toast.duration]);

  useEffect(() => {
    if (exiting) {
      const t = setTimeout(() => onDismiss(toast.id), 200);
      return () => clearTimeout(t);
    }
  }, [exiting, toast.id, onDismiss]);

  const colors = TYPE_COLORS[toast.type];

  return (
    <div
      style={{
        pointerEvents: "auto",
        minWidth: 200,
        maxWidth: 360,
        position: "relative",
        overflow: "hidden",
        background: "#262626",
        borderLeft: `2px solid ${colors.border}`,
        borderRadius: 4,
        padding: "8px 12px",
        fontSize: 14,
        color: "#f5f5f5",
        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.3)",
        transition: "opacity 0.2s, transform 0.2s",
        opacity: exiting ? 0 : 1,
        transform: exiting ? "translateX(16px)" : "translateX(0)",
      }}
      onClick={() => setExiting(true)}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          backgroundColor: colors.border,
          opacity: 0.12,
          animation: `toast-progress ${toast.duration}ms linear forwards`,
        }}
      />
      <span style={{ position: "relative", color: colors.iconColor, marginRight: 8, fontWeight: "bold" }}>{colors.icon}</span>
      {toast.accentColor && (
        <span
          style={{
            position: "relative",
            display: "inline-block",
            width: 10,
            height: 10,
            borderRadius: 2,
            backgroundColor: toast.accentColor,
            verticalAlign: "middle",
            marginRight: 6,
          }}
        />
      )}
      <span style={{ position: "relative" }}>{toast.message}</span>
    </div>
  );
}
