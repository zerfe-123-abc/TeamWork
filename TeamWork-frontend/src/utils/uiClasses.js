export const BUTTON_BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";

export const BUTTON_VARIANTS = {
  primary:
    "bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 focus-visible:outline-indigo-600",
  secondary:
    "border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 focus-visible:outline-indigo-600",
  outline:
    "border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 focus-visible:outline-indigo-600",
  destructive:
    "bg-red-600 text-white shadow-xs hover:bg-red-700 focus-visible:outline-red-600",
  destructiveOutline:
    "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 focus-visible:outline-red-600",
  ghost:
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-indigo-600",
};

export const BUTTON_SIZES = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-sm",
};

export function getButtonClasses({
  variant = "primary",
  size = "md",
  className = "",
} = {}) {
  const resolvedVariant = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
  const resolvedSize = BUTTON_SIZES[size] || BUTTON_SIZES.md;
  return `${BUTTON_BASE_CLASSES} ${resolvedVariant} ${resolvedSize} ${className}`.trim();
}

export const INPUT_BASE_CLASSES =
  "block w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

export const INPUT_STATES = {
  default: "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20",
  error: "border-red-400 focus:border-red-600 focus:ring-red-500/20",
};

export function getInputClasses({ hasError = false, className = "" } = {}) {
  const stateClasses = hasError ? INPUT_STATES.error : INPUT_STATES.default;
  return `${INPUT_BASE_CLASSES} ${stateClasses} ${className}`.trim();
}

export const LABEL_CLASSES = "block text-sm font-medium text-slate-700 mb-1.5";
export const HELPER_TEXT_CLASSES = "mt-1.5 text-xs text-slate-500";
export const FIELD_ERROR_CLASSES = "mt-1.5 text-xs font-medium text-red-600";
