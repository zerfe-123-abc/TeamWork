const ROLE_CONFIG = {
  OWNER: {
    label: "Owner",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
  ADMIN: {
    label: "Admin",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  MEMBER: {
    label: "Member",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
};

export default function RoleBadge({ role, className = "" }) {
  const normalized = (role || "").toUpperCase();

  const current = ROLE_CONFIG[normalized] || {
    label: role || "Member",
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${current.bg} ${current.text} ${current.border} ${className}`.trim()}
    >
      {current.label}
    </span>
  );
}
