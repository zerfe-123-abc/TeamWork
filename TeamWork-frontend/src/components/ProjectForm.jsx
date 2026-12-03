import { useState } from "react";
import { LABEL_CLASSES, getInputClasses } from "../utils/uiClasses";
import Alert from "./ui/Alert";
import Button from "./ui/Button";

const getInitialFormState = (initialData) => ({
  name: initialData?.name || "",
  description: initialData?.description || "",
  status: initialData?.status || "PLANNING",
  dueDate: initialData?.dueDate ? initialData.dueDate.slice(0, 10) : "",
});

export default function ProjectForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel,
  isSubmitting = false,
  error = "",
}) {
  const [formData, setFormData] = useState(() =>
    getInitialFormState(initialData)
  );
  const [validationError, setValidationError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setValidationError("Project name is required.");
      return;
    }

    if (!formData.dueDate) {
      setValidationError("Target due date is required.");
      return;
    }

    setValidationError("");
    onSubmit(formData);
  };

  const displayedError = validationError || error;
  const isEditMode = Boolean(initialData);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {displayedError && (
        <Alert variant="error" message={displayedError} />
      )}

      {/* Name */}
      <div>
        <label htmlFor="project-name" className={LABEL_CLASSES}>
          Project Name <span className="text-red-600" aria-hidden="true">*</span>
        </label>

        <input
          id="project-name"
          type="text"
          required
          placeholder="e.g. Mobile Experience"
          value={formData.name}
          onChange={(e) => {
            setValidationError("");
            setFormData({
              ...formData,
              name: e.target.value,
            });
          }}
          className={getInputClasses()}
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="project-description" className={LABEL_CLASSES}>
          Description
        </label>

        <textarea
          id="project-description"
          rows={3}
          placeholder="Describe the project..."
          value={formData.description}
          onChange={(e) => {
            setValidationError("");
            setFormData({
              ...formData,
              description: e.target.value,
            });
          }}
          className={getInputClasses({ className: "resize-none" })}
        />
      </div>

      {/* Status + Due Date */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-status" className={LABEL_CLASSES}>
            {isEditMode ? "Status" : "Initial Status"}
          </label>

          <select
            id="project-status"
            value={formData.status}
            onChange={(e) => {
              setValidationError("");
              setFormData({
                ...formData,
                status: e.target.value,
              });
            }}
            className={getInputClasses()}
          >
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div>
          <label htmlFor="project-dueDate" className={LABEL_CLASSES}>
            Target Due Date <span className="text-red-600" aria-hidden="true">*</span>
          </label>

          <input
            id="project-dueDate"
            type="date"
            required
            value={formData.dueDate}
            onChange={(e) => {
              setValidationError("");
              setFormData({
                ...formData,
                dueDate: e.target.value,
              });
            }}
            className={getInputClasses()}
          />
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end sm:gap-3">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onCancel}>
          Cancel
        </Button>

        <Button type="submit" variant="primary" loading={isSubmitting} disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
