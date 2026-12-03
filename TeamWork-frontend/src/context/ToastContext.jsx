import { useCallback, useMemo, useRef, useState } from "react";
import ToastContainer from "../components/ui/ToastContainer";
import ToastContext from "./toastContext";

const DEFAULT_DURATION_MS = 4000;
const MAX_VISIBLE_TOASTS = 4;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const nextIdRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const showToast = useCallback((optionsOrType, legacyMessage, legacyDuration) => {
    const normalized =
      typeof optionsOrType === "string"
        ? {
            type: optionsOrType,
            message: legacyMessage,
            duration: legacyDuration,
          }
        : optionsOrType || {};

    const message = typeof normalized.message === "string" ? normalized.message.trim() : "";
    if (!message) return null;

    const validTypes = ["success", "error", "warning", "info"];
    const type = validTypes.includes(normalized.type) ? normalized.type : "info";
    const duration =
      typeof normalized.duration === "number" ? normalized.duration : DEFAULT_DURATION_MS;

    const id = `toast-${++nextIdRef.current}`;

    setToasts((prev) => [
      ...prev.slice(-(MAX_VISIBLE_TOASTS - 1)),
      { id, type, message, duration },
    ]);

    return id;
  }, []);

  const contextValue = useMemo(
    () => ({
      toasts,
      showToast,
      dismissToast,
      clearToasts,
    }),
    [toasts, showToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
};
