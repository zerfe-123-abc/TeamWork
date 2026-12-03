import { AlertTriangle } from "lucide-react";
import Button from "./Button";
import Modal from "./Modal";

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to perform this action? This can affect team members and active tasks.",
  confirmText = "Confirm",
  cancelText = "Cancel",
  isDestructive = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-3.5 sm:gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
            isDestructive
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-amber-200 bg-amber-50 text-amber-600"
          }`}
        >
          <AlertTriangle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="text-sm text-slate-600 leading-relaxed">{message}</div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end sm:gap-3">
        <Button type="button" variant="secondary" size="md" onClick={onClose}>
          {cancelText}
        </Button>
        <Button
          type="button"
          variant={isDestructive ? "destructive" : "primary"}
          size="md"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
