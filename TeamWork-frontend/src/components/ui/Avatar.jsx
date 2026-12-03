import { getAvatarColor, getInitials } from "../../utils/avatarHelpers";

const SIZE_MAP = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-11 w-11 text-sm",
  xl: "h-14 w-14 text-base",
};

export default function Avatar({
  name = "User",
  initials,
  avatar,
  badgeColor,
  colorKey,
  size = "md",
  className = "",
}) {
  const displayName = name || "User";
  const computedInitials = initials || getInitials(displayName);
  const resolvedBadgeColor = badgeColor || getAvatarColor(colorKey ?? displayName);
  const selectedSize = SIZE_MAP[size] || SIZE_MAP.md;

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={displayName}
        className={`inline-block rounded-full object-cover shrink-0 ring-1 ring-slate-200 ${selectedSize} ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={displayName}
      title={displayName}
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shadow-xs shrink-0 select-none ${resolvedBadgeColor} ${selectedSize} ${className}`}
    >
      <span aria-hidden="true">{computedInitials}</span>
    </div>
  );
}
