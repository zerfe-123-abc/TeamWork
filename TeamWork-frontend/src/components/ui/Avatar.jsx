export default function Avatar({
  name = "User",
  initials,
  avatar,
  badgeColor = "bg-indigo-600",
  size = "md",
  className = "",
}) {
  const computedInitials =
    initials ||
    name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const sizeMap = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-xs",
    lg: "h-11 w-11 text-sm",
    xl: "h-14 w-14 text-base",
  };

  const selectedSize = sizeMap[size] || sizeMap.md;

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`inline-block rounded-full object-cover shrink-0 ${selectedSize} ${className}`}
      />
    );
  }

  return (
    <div
      title={name}
      className={`inline-flex items-center justify-center rounded-full font-bold text-white shadow-xs shrink-0 select-none ${badgeColor} ${selectedSize} ${className}`}
    >
      {computedInitials}
    </div>
  );
}
