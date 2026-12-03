import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const TOAST_STYLES = {
  success: {
    border: "border-emerald-200",
    iconBg: "bg-emerald-50 text-emerald-600",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-red-200",
    iconBg: "bg-red-50 text-red-600",
    Icon: AlertCircle,
  },
  warning: {
    border: "border-amber-200",
    iconBg: "bg-amber-50 text-amber-600",
    Icon: AlertTriangle,
  },
  info: {
    border: "border-sky-200",
    iconBg: "bg-sky-50 text-sky-600",
    Icon: Info,
  },
};

function ToastItem({ toast, onDismiss }) {
  const [isPaused, setIsPaused] = useState(false);
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
  const Icon = style.Icon;
  const isError = toast.type === "error";

  useEffect(() => {
    if (!toast.duration || toast.duration <= 0 || isPaused) {
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      onDismiss(toast.id);
    }, toast.duration);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [toast.id, toast.duration, isPaused, onDismiss]);

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg ring-1 ring-slate-900/5 transition-all ${style.border}`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" strokeWidth={2} />
      </div>

      <p className="min-w-0 flex-1 pt-0.5 text-sm font-medium text-slate-900 leading-snug break-words">
        {toast.message}
      </p>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 shrink-0 cursor-pointer"
      >
        <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) {
    return (
      <div
        role="region"
        aria-label="Notifications"
        className="sr-only"
      />
    );
  }

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 left-4 right-4 z-[60] flex flex-col gap-2.5 sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
