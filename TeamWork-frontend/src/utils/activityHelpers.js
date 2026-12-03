export const TASK_ACTIVITY_ACTIONS = [
  "TASK_CREATED",
  "TASK_UPDATED",
  "TASK_ASSIGNED",
  "TASK_ARCHIVED",
  "TASK_RESTORED",
];

export const PROJECT_ACTIVITY_ACTIONS = [
  "PROJECT_CREATED",
  "PROJECT_UPDATED",
  "PROJECT_ARCHIVED",
  "PROJECT_RESTORED",
];

export const TEAM_ACTIVITY_ACTIONS = [
  "TEAM_CREATED",
  "TEAM_UPDATED",
  "TEAM_ARCHIVED",
  "TEAM_UNARCHIVED",
  "INVITATION_CANCELLED",
  "MEMBER_JOINED",
  "MEMBER_ROLE_UPDATED",
  "MEMBER_LEFT",
  "MEMBER_REMOVED",
  "OWNERSHIP_TRANSFERRED",
];

export const COMMENT_ACTIVITY_ACTIONS = [
  "COMMENT_CREATED",
  "COMMENT_UPDATED",
  "COMMENT_DELETED",
];

export const ACTIVITY_CATEGORY_FILTERS = [
  { key: "ALL", label: "All Activities", actions: [] },
  { key: "TASKS", label: "Tasks", actions: TASK_ACTIVITY_ACTIONS },
  { key: "PROJECTS", label: "Projects", actions: PROJECT_ACTIVITY_ACTIONS },
  { key: "TEAMS", label: "Teams", actions: TEAM_ACTIVITY_ACTIONS },
  { key: "COMMENTS", label: "Comments", actions: COMMENT_ACTIVITY_ACTIONS },
];

const ROLE_LABELS = {
  OWNER: "owner",
  ADMIN: "admin",
  MEMBER: "member",
};

const formatRoleLabel = (role) => {
  if (typeof role !== "string" || !role.trim()) return "";
  const normalized = role.trim().toUpperCase();
  if (ROLE_LABELS[normalized]) return ROLE_LABELS[normalized];
  return role.trim().replaceAll("_", " ").toLowerCase();
};

const formatStatusLabel = (status) => {
  if (typeof status !== "string" || !status.trim()) return "";
  return status.trim().replaceAll("_", " ").toLowerCase();
};

/**
 * Map a backend Activity object to a human-readable verb phrase (without actor name).
 */
export const getActivityActionText = (activity) => {
  const action = activity?.action;
  const metadata = activity?.metadata;

  switch (action) {
    case "COMMENT_CREATED":
      return "commented on a task";
    case "COMMENT_UPDATED":
      return "edited a comment";
    case "COMMENT_DELETED":
      return "deleted a comment";
    case "TASK_CREATED":
      return "created a new task";
    case "TASK_ASSIGNED":
      return "assigned a task";
    case "TASK_UPDATED": {
      const changes = metadata?.changes;
      if (changes && typeof changes === "object") {
        const changedKeys = Object.keys(changes);
        if (changedKeys.length === 1 && changedKeys[0] === "status" && changes.status?.newValue) {
          return `updated task status to ${formatStatusLabel(changes.status.newValue)}`;
        }
        if (changedKeys.length === 1 && changedKeys[0] === "priority" && changes.priority?.newValue) {
          return `updated task priority to ${formatStatusLabel(changes.priority.newValue)}`;
        }
        if (changedKeys.length === 1 && changedKeys[0] === "assignedTo" && changes.assignedTo?.newValue === null) {
          return "unassigned a task";
        }
      }
      return "updated a task";
    }
    case "TASK_ARCHIVED":
      return "archived a task";
    case "TASK_RESTORED":
      return "restored a task";
    case "PROJECT_CREATED":
      return "created a new project";
    case "PROJECT_UPDATED":
      return "updated project details";
    case "PROJECT_ARCHIVED":
      return "archived a project";
    case "PROJECT_RESTORED":
      return "restored a project";
    case "TEAM_CREATED":
      return "created the team";
    case "TEAM_UPDATED":
      return "updated team details";
    case "TEAM_ARCHIVED":
      return "archived the team";
    case "TEAM_UNARCHIVED":
      return "unarchived the team";
    case "INVITATION_CANCELLED":
      return "cancelled a team invitation";
    case "MEMBER_JOINED":
      return "joined the team";
    case "MEMBER_ROLE_UPDATED": {
      const nextRole = metadata?.changes?.newRole || metadata?.role;
      const roleLabel = formatRoleLabel(nextRole);
      return roleLabel
        ? `updated a member's role to ${roleLabel}`
        : "updated a member's role";
    }
    case "MEMBER_LEFT":
      return "left the team";
    case "MEMBER_REMOVED":
      return "removed a member from the team";
    case "OWNERSHIP_TRANSFERRED":
      return "transferred team ownership";
    default:
      return "performed a workspace action";
  }
};

/**
 * Format full activity description including actor display name fallback.
 */
export const formatActivityDescription = (activity) => {
  const actorName = activity?.actor?.name || "A team member";
  return `${actorName} ${getActivityActionText(activity)}`;
};

/**
 * Extract the task destination path for Task and Comment activities when available.
 */
export const getActivityTaskDestination = (activity) => {
  if (!activity) return null;

  if (activity.entityType === "Task" && activity.entityId) {
    return `/tasks/${activity.entityId}`;
  }

  if (activity.entityType === "Comment") {
    const rawTaskRef = activity.metadata?.task;
    const taskId =
      typeof rawTaskRef === "object" && rawTaskRef !== null
        ? rawTaskRef._id || rawTaskRef.id
        : rawTaskRef;

    if (typeof taskId === "string" && taskId.trim()) {
      return `/tasks/${taskId.trim()}`;
    }
  }

  return null;
};
