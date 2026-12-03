import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  Edit,
  Plus,
  AlertCircle,
  Users,
  Clock3,
  Archive,
  ArchiveRestore,
  ArrowRight,
} from "lucide-react";

import apiClient from "../api/client";
import { getActivityActionText } from "../utils/activityHelpers";
import { getButtonClasses } from "../utils/uiClasses";

import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import PriorityBadge from "../components/ui/PriorityBadge";
import RoleBadge from "../components/ui/RoleBadge";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";

import Modal from "../components/ui/Modal";
import ProjectForm from "../components/ProjectForm";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import PageLoader from "../components/ui/PageLoader";

const formatDate = (date) => {
  if (!date) return "No date";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "No date";
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return parsedDate.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const ProjectDetails = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [teamDetails, setTeamDetails] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadErrorStatus, setLoadErrorStatus] = useState(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editModalError, setEditModalError] = useState("");

  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const { user } = useAuth();
  const { showToast } = useToast();

  const showActionFeedback = (type, message) => {
    showToast({ type, message });
  };

  const refreshProjectActivities = async () => {
    try {
      const activityResponse = await apiClient.get(
        `/activities?projectId=${projectId}&limit=5`
      );
      const activityData =
        activityResponse.data?.data ??
        activityResponse.data;
      const rawActivities =
        activityData?.activities?.activities ??
        activityData?.activities ??
        activityData ??
        [];
      setActivities(Array.isArray(rawActivities) ? rawActivities : []);
    } catch (activityErr) {
      console.error("Failed to refresh project activities:", activityErr);
    }
  };

  const handleUpdateProject = async (formData) => {
    try {
      setIsUpdating(true);
      setEditModalError("");

      const response = await apiClient.patch(`/projects/${projectId}`, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        status: formData.status,
        dueDate: formData.dueDate || null,
      });

      const updatedProject =
        response.data?.updatedProject ??
        response.updatedProject;

      setProject((prev) => ({
        ...prev,
        ...updatedProject,
      }));

      setIsEditModalOpen(false);
      setEditModalError("");
      showActionFeedback("success", "Project updated successfully.");
      await refreshProjectActivities();
    } catch (err) {
      setEditModalError(
        err.message ||
        "Failed to update project."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleArchiveProject = async () => {
    if (!project || project.archivedAt || teamDetails?.archivedAt) {
      return;
    }

    try {
      await apiClient.delete(`/projects/${projectId}`);

      setProject((prev) =>
        prev
          ? { ...prev, archivedAt: new Date().toISOString() }
          : prev
      );
      showActionFeedback("success", `Project "${project.name}" archived.`);
      await refreshProjectActivities();
    } catch (err) {
      showActionFeedback(
        "error",
        err.message || "Failed to archive project."
      );
    }
  };

  const handleRestoreProject = async () => {
    if (!project || !project.archivedAt || teamDetails?.archivedAt) {
      return;
    }

    try {
      setIsRestoring(true);
      const response = await apiClient.patch(`/projects/${projectId}/restore`);
      const data = response?.data ?? response;
      const restoredProject = data?.restoredProject ?? response?.restoredProject;

      setProject((prev) => ({
        ...prev,
        ...(restoredProject || {}),
        archivedAt: null,
      }));
      showActionFeedback(
        "success",
        response?.message || data?.message || "Project restored successfully."
      );
      await refreshProjectActivities();
    } catch (err) {
      showActionFeedback(
        "error",
        err.message || "Failed to restore project."
      );
    } finally {
      setIsRestoring(false);
    }
  };

  // --------------------------------------------------
  // Fetch project details
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const fetchProjectDetails = async () => {
      try {
        setLoading(true);
        setError("");
        setLoadErrorStatus(null);

        // ---------------------------------------------
        // Project
        // ---------------------------------------------

        const projectResponse = await apiClient.get(
          `/projects/${projectId}`
        );

        const projectData =
          projectResponse.data?.data ??
          projectResponse.data;

        const fetchedProject =
          projectData?.project ?? projectData;

        if (!isMounted) return;
        setProject(fetchedProject);

        const teamId =
          fetchedProject?.team?._id ||
          fetchedProject?.team?.id ||
          fetchedProject?.team;

        const requests = [
          apiClient.get(`/tasks?projectId=${projectId}`),
          apiClient.get(`/activities?projectId=${projectId}&limit=5`),
        ];

        if (teamId) {
          requests.push(apiClient.get(`/teams/${teamId}/members`));
          requests.push(apiClient.get(`/teams/${teamId}`));
        }

        const [taskResult, activityResult, membersResult, teamResult] =
          await Promise.allSettled(requests);

        if (!isMounted) return;

        if (taskResult.status === "fulfilled") {
          const taskData =
            taskResult.value.data?.data ??
            taskResult.value.data;

          const fetchedTasks = Array.isArray(taskData)
            ? taskData
            : taskData?.tasks ?? [];

          setTasks(fetchedTasks);
        } else {
          setTasks([]);
        }

        if (activityResult.status === "fulfilled") {
          const activityData =
            activityResult.value.data?.data ??
            activityResult.value.data;

          const rawActivities =
            activityData?.activities?.activities ??
            activityData?.activities ??
            activityData ??
            [];

          setActivities(Array.isArray(rawActivities) ? rawActivities : []);
        } else {
          setActivities([]);
        }

        if (membersResult?.status === "fulfilled") {
          const memberData =
            membersResult.value.data?.data ??
            membersResult.value.data;

          const fetchedMembers = Array.isArray(memberData)
            ? memberData
            : memberData?.members ?? [];

          setTeamMembers(fetchedMembers);
        } else {
          setTeamMembers([]);
        }

        if (teamResult?.status === "fulfilled") {
          const teamData =
            teamResult.value.data?.team ??
            teamResult.value.data;

          setTeamDetails(teamData || null);
        } else {
          setTeamDetails(null);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error(
          "Failed to load project details:",
          err
        );

        setLoadErrorStatus(err.status || null);
        setError(
          err.message ||
          "Failed to load project details."
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProjectDetails();
    return () => {
      isMounted = false;
    };
  }, [projectId]);

  // --------------------------------------------------
  // Task statistics
  // --------------------------------------------------

  const todoTasks = useMemo(
    () =>
      tasks.filter((task) => task.status === "TODO"),
    [tasks]
  );

  const inProgressTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.status === "IN_PROGRESS"
      ),
    [tasks]
  );

  const completedTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.status === "COMPLETED"
      ),
    [tasks]
  );

  const progress =
    tasks.length === 0
      ? 0
      : Math.round(
        (completedTasks.length / tasks.length) * 100
      );

  // --------------------------------------------------
  // Recent project activity
  // --------------------------------------------------

  const recentActivities = useMemo(() => {
    return [...activities]
      .sort((a, b) => {
        const timeA = new Date(a?.createdAt).getTime();
        const timeB = new Date(b?.createdAt).getTime();
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
      })
      .slice(0, 5);
  }, [activities]);

  const currentUserId = user?.id || user?._id;

  const currentUserMembership = teamMembers.find((member) => {
    if (member.leftAt !== null && member.leftAt !== undefined) {
      return false;
    }

    const memberUserId =
      member.user?._id || member.user?.id || member.user;

    return Boolean(
      currentUserId &&
      memberUserId?.toString() === currentUserId.toString()
    );
  });

  const projectOwnerId =
    project?.owner?._id || project?.owner?.id || project?.owner;

  const canManageProject =
    Boolean(currentUserMembership) &&
    (
      ["OWNER", "ADMIN"].includes(currentUserMembership.role) ||
      (Boolean(currentUserId) &&
        projectOwnerId?.toString() === currentUserId.toString())
    );

  // --------------------------------------------------
  // Loading
  // --------------------------------------------------

  if (loading) {
    return (
      <PageLoader message="Loading project details..." />
    );
  }

  // --------------------------------------------------
  // Error / not found
  // --------------------------------------------------

  if (error || !project) {
    const isForbidden = loadErrorStatus === 403;

    return (
      <div className="max-w-4xl mx-auto py-12">
        <EmptyState
          icon={AlertCircle}
          title={isForbidden ? "Access Denied" : "Project Not Found"}
          description={
            error ||
            `No project with identifier "${projectId}" exists in TeamFlow.`
          }
          actionLabel="Back to Projects"
          onAction={() => navigate("/projects")}
        />
      </div>
    );
  }

  const owner = project.owner || null;
  const team = teamDetails || project.team || null;
  const isProjectArchived = Boolean(project.archivedAt);
  const isTeamArchived = Boolean(teamDetails?.archivedAt);
  const isReadOnly = isProjectArchived || isTeamArchived;

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}

      <PageHeader
        title={project.name}
        description={
          project.description ||
          "No project description."
        }
        backTo="/projects"
        backLabel="Back to Projects"
        badge={
          <StatusBadge status={project.status} />
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isReadOnly && (
              <Link
                to="/tasks"
                className={getButtonClasses({
                  variant: "primary",
                  size: "sm",
                })}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Link>
            )}
            {canManageProject && !isReadOnly && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditModalError("");
                    setIsEditModalOpen(true);
                  }}
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit Project
                </Button>
                <Button
                  type="button"
                  variant="destructiveOutline"
                  size="sm"
                  onClick={() => setIsArchiveDialogOpen(true)}
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive
                </Button>
              </>
            )}
            {canManageProject && isProjectArchived && !isTeamArchived && (
              <button
                type="button"
                disabled={isRestoring}
                onClick={handleRestoreProject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArchiveRestore className="h-3.5 w-3.5" />
                {isRestoring ? "Restoring..." : "Restore Project"}
              </button>
            )}
          </div>
        }
      />

      {/* Archived / read-only notice */}

      {isReadOnly && (
        <Alert variant="warning">
          {isTeamArchived
            ? "This project belongs to an archived team and is read-only. Existing tasks and activity history remain visible, while editing, adding tasks, archiving, and restoring are disabled."
            : "This project is archived and read-only. Its existing tasks and activity history remain visible, while editing and task or comment changes are disabled until the project is restored."}
        </Alert>
      )}

      {/* Summary */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

        {/* Owner */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Project Owner
          </p>

          <div className="mt-3 flex items-center gap-3">
            <Avatar
              name={owner?.name || "Unknown"}
              colorKey={owner?._id || owner?.id || owner?.name}
              size="sm"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {owner?.name || "Unknown"}
              </p>

              <p className="truncate text-xs text-slate-500">
                {owner?.email || ""}
              </p>
            </div>
          </div>
        </div>

        {/* Team */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Team
          </p>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
              <Users className="h-4 w-4 text-indigo-600" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {team?.name || "Unknown Team"}
              </p>

              <p className="text-xs text-slate-500">
                {teamMembers.length} active members
              </p>
            </div>
          </div>
        </div>

        {/* Due date */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Due Date
          </p>

          <div className="mt-3 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600" />

            <p className="text-sm font-semibold text-slate-900">
              {formatDate(project.dueDate)}
            </p>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Created {formatDate(project.createdAt)}
          </p>
        </div>

        {/* Progress */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Completion
            </p>

            <span className="text-sm font-bold text-slate-900">
              {progress}%
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${progress === 100
                ? "bg-emerald-500"
                : "bg-indigo-600"
                }`}
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {completedTasks.length} of {tasks.length} tasks completed
          </p>
        </div>
      </div>

      {/* Main content */}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* Tasks */}

        <div className="space-y-5 lg:col-span-2">

          {/* Task statistics */}

          <div className="grid grid-cols-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">

            <div className="border-r border-slate-100 p-4 text-center">
              <p className="text-xs font-medium text-slate-500">
                To Do
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                {todoTasks.length}
              </p>
            </div>

            <div className="border-r border-slate-100 p-4 text-center">
              <p className="text-xs font-medium text-amber-600">
                In Progress
              </p>

              <p className="mt-1 text-xl font-bold text-amber-700">
                {inProgressTasks.length}
              </p>
            </div>

            <div className="p-4 text-center">
              <p className="text-xs font-medium text-emerald-600">
                Completed
              </p>

              <p className="mt-1 text-xl font-bold text-emerald-700">
                {completedTasks.length}
              </p>
            </div>
          </div>

          {/* Project tasks */}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Project Tasks
                </h3>

                <p className="mt-0.5 text-xs text-slate-500">
                  {tasks.length} active task
                  {tasks.length !== 1 ? "s" : ""}
                </p>
              </div>

              <Link
                to="/tasks"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-sm"
              >
                <span>Task Board</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {tasks.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No tasks yet
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Create a task to start tracking work
                  on this project.
                </p>

                {!isReadOnly && (
                  <Link
                    to="/tasks"
                    className={getButtonClasses({
                      variant: "primary",
                      size: "sm",
                      className: "mt-4",
                    })}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Task
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">

                {tasks.map((task) => {
                  const assignee = task.assignedTo || null;

                  return (
                    <div
                      key={task._id || task.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/80"
                    >
                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/tasks/${task._id || task.id}`}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-sm"
                          >
                            {task.name}
                          </Link>

                          <PriorityBadge
                            priority={task.priority}
                          />
                        </div>

                        <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                          {task.description || "No description"}
                        </p>

                        <div className="mt-2 text-xs text-slate-500">
                          Due {formatDate(task.dueDate)}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">

                        <StatusBadge
                          status={task.status}
                        />

                        {assignee && (
                          <Avatar
                            name={assignee.name || "Unknown"}
                            colorKey={assignee._id || assignee.id || assignee.name}
                            size="xs"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}

        <div className="space-y-5">

          {/* Recent project activity */}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">

            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recent Project Activity
                </h3>

                <p className="mt-0.5 text-xs text-slate-500">
                  Latest updates on this project
                </p>
              </div>

              <Link
                to={`/activity?projectId=${encodeURIComponent(projectId)}`}
                state={project?.name ? { projectId, projectName: project.name } : undefined}
                className="inline-flex shrink-0 items-center gap-1 rounded-sm text-xs font-semibold text-indigo-600 transition hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <span>View all project activity</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <div className="p-8 text-center">
                <Clock3 className="mx-auto h-5 w-5 text-slate-300" />

                <p className="mt-2 text-xs text-slate-500">
                  No recent activity.
                </p>
              </div>
            ) : (
              <div className="space-y-4 p-5">

                {recentActivities.map((activity) => {
                  const actor = activity.actor || null;

                  return (
                    <div
                      key={activity._id || activity.id}
                      className="flex items-start gap-3"
                    >
                      <Avatar
                        name={actor?.name || "Unknown"}
                        colorKey={actor?._id || actor?.id || actor?.name}
                        size="xs"
                      />

                      <div className="min-w-0">
                        <p className="text-xs leading-5 text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {actor?.name || "A team member"}
                          </span>{" "}

                          {getActivityActionText(activity)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Team members */}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">

            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">
                Team Members
              </h3>

              <p className="mt-0.5 text-xs text-slate-500">
                {team?.name || "Unknown Team"}
              </p>
            </div>

            <div className="space-y-3 p-5">

              {teamMembers.map((member) => {
                // The populated user is inside member.user
                const user = member.user || null;

                return (
                  <div
                    key={member._id || member.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">

                      <Avatar
                        name={user?.name || "Unknown"}
                        colorKey={user?._id || user?.id || user?.name}
                        size="xs"
                      />

                      <p className="truncate text-xs font-semibold text-slate-900">
                        {user?.name || "Unknown"}
                      </p>
                    </div>

                    <RoleBadge role={member.role} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditModalError("");
        }}
        title="Edit Project"
        description="Update your project details."
      >
        <ProjectForm
          key={`${project._id || project.id}-${project.updatedAt || project.name}`}
          initialData={project}
          onSubmit={handleUpdateProject}
          onCancel={() => {
            setIsEditModalOpen(false);
            setEditModalError("");
          }}
          submitLabel="Save Changes"
          isSubmitting={isUpdating}
          error={editModalError}
        />
      </Modal>
      <ConfirmDialog
        isOpen={isArchiveDialogOpen}
        onClose={() => setIsArchiveDialogOpen(false)}
        onConfirm={handleArchiveProject}
        title="Archive Project"
        message={`Are you sure you want to archive "${project.name}"? Its tasks will remain visible in read-only mode until restored.`}
        confirmText="Archive Project"
        isDestructive={true}
      />
    </div>
  );
};

export default ProjectDetails;