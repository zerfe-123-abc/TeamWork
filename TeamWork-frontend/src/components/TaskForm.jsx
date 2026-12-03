import { useState } from "react";
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, getInputClasses } from "../utils/uiClasses";
import Alert from "./ui/Alert";
import Button from "./ui/Button";

const getInitialFormState = (initialData, defaultProjectId, projects) => {
  const initialProject =
    initialData?.project?._id ||
    initialData?.project?.id ||
    initialData?.project ||
    defaultProjectId ||
    projects[0]?._id ||
    projects[0]?.id ||
    "";

  const initialAssignee =
    initialData?.assignedTo?._id ||
    initialData?.assignedTo?.id ||
    initialData?.assignedTo ||
    "";

  return {
    name: initialData?.name || "",
    description: initialData?.description || "",
    projectId: initialProject ? initialProject.toString() : "",
    assignedTo: initialAssignee ? initialAssignee.toString() : "",
    status: initialData?.status || "TODO",
    priority: initialData?.priority || "MEDIUM",
    dueDate: initialData?.dueDate ? String(initialData.dueDate).slice(0, 10) : "",
  };
};

export default function TaskForm({
  initialData = null,
  projects = [],
  defaultProjectId = "",
  members = [],
  onSubmit,
  onCancel,
  submitLabel,
  isSubmitting = false,
  error = "",
}) {
  const isEditMode = Boolean(initialData);

  const [formData, setFormData] = useState(() =>
    getInitialFormState(initialData, defaultProjectId, projects)
  );
  const [validationError, setValidationError] = useState("");

  const normalizedMembers = members.map((member) => {
    const userObj = member.user && typeof member.user === "object" ? member.user : member;
    return {
      id: (userObj._id || userObj.id || member._id || member.id || "").toString(),
      name: userObj.name || "Team Member",
    };
  });

  const existingAssigneeObj =
    initialData?.assignedTo && typeof initialData.assignedTo === "object"
      ? initialData.assignedTo
      : null;
  const existingAssigneeId = (
    existingAssigneeObj?._id ||
    existingAssigneeObj?.id ||
    initialData?.assignedTo ||
    ""
  ).toString();
  const hasExistingAssigneeInList =
    !existingAssigneeId ||
    normalizedMembers.some((member) => member.id === existingAssigneeId);

  const handleChange = (field, value) => {
    setValidationError("");
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setValidationError("Task title is required.");
      return;
    }

    if (!isEditMode && !formData.projectId) {
      setValidationError("Please select an active project.");
      return;
    }

    if (!formData.dueDate) {
      setValidationError("Due date is required.");
      return;
    }

    setValidationError("");

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      status: formData.status,
      priority: formData.priority,
      dueDate: formData.dueDate,
      assignedTo: formData.assignedTo || null,
    };

    if (!isEditMode) {
      payload.projectId = formData.projectId;
    }

    onSubmit(payload);
  };

  const displayedError = validationError || error;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {displayedError && (
        <Alert variant="error" message={displayedError} />
      )}

      {/* Title */}
      <div>
        <label htmlFor="task-name" className={LABEL_CLASSES}>
          Task Title <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id="task-name"
          type="text"
          required
          placeholder="e.g. Build login page"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          className={getInputClasses()}
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="task-description" className={LABEL_CLASSES}>
          Description
        </label>
        <textarea
          id="task-description"
          rows={3}
          placeholder="Describe the task..."
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          className={getInputClasses({ className: "resize-none" })}
        />
      </div>

      {/* Project (Create mode only) */}
      {!isEditMode && (
        <div>
          <label htmlFor="task-project" className={LABEL_CLASSES}>
            Project <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <select
            id="task-project"
            required
            value={formData.projectId}
            onChange={(e) => handleChange("projectId", e.target.value)}
            className={getInputClasses()}
          >
            <option value="">Select a project</option>
            {projects.map((project) => {
              const pId = (project._id || project.id).toString();
              return (
                <option key={pId} value={pId}>
                  {project.name}
                </option>
              );
            })}
          </select>

          {projects.length === 0 && (
            <p className={FIELD_ERROR_CLASSES}>
              This team has no active projects. Create an active project first.
            </p>
          )}
        </div>
      )}

      {/* Assignee */}
      <div>
        <label htmlFor="task-assignee" className={LABEL_CLASSES}>
          Assignee
        </label>
        <select
          id="task-assignee"
          value={formData.assignedTo}
          onChange={(e) => handleChange("assignedTo", e.target.value)}
          className={getInputClasses()}
        >
          <option value="">Unassigned</option>
          {!hasExistingAssigneeInList && (
            <option value={existingAssigneeId}>
              {existingAssigneeObj?.name || "Former Member"} (Inactive)
            </option>
          )}
          {normalizedMembers.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </div>

      {/* Status + Priority */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="task-status" className={LABEL_CLASSES}>
            Status
          </label>
          <select
            id="task-status"
            value={formData.status}
            onChange={(e) => handleChange("status", e.target.value)}
            className={getInputClasses()}
          >
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <div>
          <label htmlFor="task-priority" className={LABEL_CLASSES}>
            Priority
          </label>
          <select
            id="task-priority"
            value={formData.priority}
            onChange={(e) => handleChange("priority", e.target.value)}
            className={getInputClasses()}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>
      </div>

      {/* Due date */}
      <div>
        <label htmlFor="task-dueDate" className={LABEL_CLASSES}>
          Due Date <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id="task-dueDate"
          type="date"
          required
          value={formData.dueDate}
          onChange={(e) => handleChange("dueDate", e.target.value)}
          className={getInputClasses()}
        />
      </div>

      {/* Buttons */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end sm:gap-3">
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onCancel}>
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          disabled={isSubmitting || (!isEditMode && projects.length === 0)}
        >
          {submitLabel || (isEditMode ? "Save Changes" : "Create Task")}
        </Button>
      </div>
    </form>
  );
}
