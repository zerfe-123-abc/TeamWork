import { FolderOpen } from "lucide-react";
import Button from "./Button";

export default function EmptyState({
  icon: Icon = FolderOpen,
  title = "No items found",
  description = "Get started by creating a new item or adjusting your filters.",
  actionLabel,
  onAction,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-10 sm:p-12 text-center ${className}`.trim()}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
        <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-600">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-6">
          <Button type="button" variant="primary" size="md" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
