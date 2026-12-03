const AVATAR_COLORS = [
  "bg-indigo-600",
  "bg-slate-700",
  "bg-emerald-700",
  "bg-amber-700",
  "bg-sky-700",
  "bg-purple-700",
];

/**
 * Extract up to two uppercase initials from a display name.
 */
export function getInitials(name = "") {
  if (typeof name !== "string") return "U";

  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U"
  );
}

/**
 * Assign a deterministic, WCAG-compliant solid background class for an avatar.
 */
export function getAvatarColor(seed = "") {
  const normalized = seed ? seed.toString() : "user";
  let hash = 0;

  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash + normalized.charCodeAt(i) * (i + 1)) % 10007;
  }

  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
