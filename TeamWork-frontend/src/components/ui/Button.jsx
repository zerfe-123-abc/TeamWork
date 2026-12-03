import { Loader2 } from "lucide-react";
import { getButtonClasses } from "../../utils/uiClasses";

export default function Button({
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  disabled = false,
  className = "",
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={getButtonClasses({ variant, size, className })}
      {...rest}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
