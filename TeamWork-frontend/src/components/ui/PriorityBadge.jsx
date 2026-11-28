import { ArrowUp, ArrowRight, ArrowDown } from "lucide-react";

export default function PriorityBadge({ priority, className = "" }) {
  const normalized = (priority || "").toUpperCase();

  const configMap = {
    HIGH: {
      label: "High",
      bg: "bg-red-50",
      text: "text-red-700",
      border: "border-red-200",
      icon: <ArrowUp className="w-3 h-3 text-red-600" />,
    },
    MEDIUM: {
      label: "Medium",
      bg: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      icon: <ArrowRight className="w-3 h-3 text-amber-600" />,
    },
    LOW: {
      label: "Low",
      bg: "bg-slate-50",
      text: "text-slate-700",
      border: "border-slate-200",
      icon: <ArrowDown className="w-3 h-3 text-slate-500" />,
    },
  };

  const current = configMap[normalized] || {
    label: priority || "Normal",
    bg: "bg-gray-50",
    text: "text-gray-700",
    border: "border-gray-200",
    icon: null,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${current.bg} ${current.text} ${current.border} ${className}`}
    >
      {current.icon}
      <span>{current.label}</span>
    </span>
  );
}
