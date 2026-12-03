import { ArrowUp, ArrowRight, ArrowDown } from "lucide-react";

const PRIORITY_CONFIG = {
  HIGH: {
    label: "High",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    iconColor: "text-red-600",
    Icon: ArrowUp,
  },
  MEDIUM: {
    label: "Medium",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    iconColor: "text-amber-600",
    Icon: ArrowRight,
  },
  LOW: {
    label: "Low",
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    iconColor: "text-slate-500",
    Icon: ArrowDown,
  },
};

export default function PriorityBadge({ priority, className = "" }) {
  const normalized = (priority || "").toUpperCase();
  const current = PRIORITY_CONFIG[normalized];
  const Icon = current?.Icon || null;

  const badgeStyles = current
    ? `${current.bg} ${current.text} ${current.border}`
    : "bg-slate-50 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeStyles} ${className}`.trim()}
    >
      {Icon && (
        <Icon
          className={`h-3 w-3 shrink-0 ${current.iconColor}`}
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
      <span>{current?.label || priority || "Normal"}</span>
    </span>
  );
}
