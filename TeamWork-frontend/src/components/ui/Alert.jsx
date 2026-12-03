import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const ALERT_VARIANTS = {
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
    iconColor: "text-emerald-600",
    dismissHover: "hover:bg-emerald-100 text-emerald-700",
    Icon: CheckCircle2,
    role: "status",
  },
  error: {
    container: "border-red-200 bg-red-50 text-red-900",
    iconColor: "text-red-600",
    dismissHover: "hover:bg-red-100 text-red-700",
    Icon: AlertCircle,
    role: "alert",
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-900",
    iconColor: "text-amber-600",
    dismissHover: "hover:bg-amber-100 text-amber-700",
    Icon: AlertTriangle,
    role: "status",
  },
  info: {
    container: "border-sky-200 bg-sky-50 text-sky-900",
    iconColor: "text-sky-600",
    dismissHover: "hover:bg-sky-100 text-sky-700",
    Icon: Info,
    role: "status",
  },
};

export default function Alert({
  variant = "info",
  title,
  message,
  children,
  onDismiss,
  action,
  className = "",
}) {
  const config = ALERT_VARIANTS[variant] || ALERT_VARIANTS.info;
  const Icon = config.Icon;
  const content = children ?? message;

  if (!content && !title) return null;

  return (
    <div
      role={config.role}
      className={`flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-start sm:justify-between ${config.container} ${className}`.trim()}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-0.5 leading-relaxed">
          {title && <p className="font-semibold">{title}</p>}
          {content && <div className="text-sm">{content}</div>}
        </div>
      </div>

      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss alert"
              className={`rounded-lg p-1 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer ${config.dismissHover}`}
            >
              <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
