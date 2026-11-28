export default function RoleBadge({ role, className = "" }) {
  const normalized = (role || "").toUpperCase();

  const configMap = {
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
      bg: "bg-gray-100",
      text: "text-gray-700",
      border: "border-gray-200",
    },
  };

  const current = configMap[normalized] || {
    label: role || "Member",
    bg: "bg-gray-50",
    text: "text-gray-600",
    border: "border-gray-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${current.bg} ${current.text} ${current.border} ${className}`}
    >
      {current.label}
    </span>
  );
}
