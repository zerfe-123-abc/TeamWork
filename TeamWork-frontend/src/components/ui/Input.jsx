import { useId } from "react";
import {
  FIELD_ERROR_CLASSES,
  HELPER_TEXT_CLASSES,
  LABEL_CLASSES,
  getInputClasses,
} from "../../utils/uiClasses";

export default function Input({
  id,
  label,
  helperText,
  error,
  required = false,
  disabled = false,
  className = "",
  containerClassName = "",
  labelClassName = "",
  ...rest
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={containerClassName}>
      {label && (
        <label
          htmlFor={inputId}
          className={`${LABEL_CLASSES} ${labelClassName}`.trim()}
        >
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <input
        id={inputId}
        required={required}
        disabled={disabled}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={getInputClasses({ hasError: Boolean(error), className })}
        {...rest}
      />

      {helperText && (
        <p id={helperId} className={HELPER_TEXT_CLASSES}>
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          {error}
        </p>
      )}
    </div>
  );
}
