import { useEffect, useMemo, useState, useContext } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  Edit,
  Plus,
  AlertCircle,
  Users,
  Clock3,
} from "lucide-react";

import apiClient from "../api/client";

import PageHeader from "../components/ui/PageHeader";
import StatusBadge from "../components/ui/StatusBadge";
import PriorityBadge from "../components/ui/PriorityBadge";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";

import Modal from "../components/ui/Modal";
import ProjectForm from "../components/ProjectForm";
import { useAuth } from "../context/AuthContext";
import PageLoader from "../components/ui/PageLoader";

const getInitials = (name = "") => {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
};

const avatarColors = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
];

const getAvatarColor = (userId = "") => {
  const index = userId
    .toString()
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return avatarColors[index % avatarColors.length];
};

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
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const { user } = useAuth();

  const handleUpdateProject = async (formData) => {
    try {
      setIsUpdating(true);
      setError("");

      const response = await apiClient.patch(`/projects/${projectId}`, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        status: formData.status,
        dueDate: formData.dueDate || null,
      });

      const updatedProject = response.data.updatedProject;

      setProject((prev) => ({
        ...prev,
        ...updatedProject,
      }));

      setIsEditModalOpen(false);

    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        "Failed to update project."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  // --------------------------------------------------
  // Fetch project details
  // --------------------------------------------------

  useEffect(() => {
    const fetchProjectDetails = async () => {
      try {
        setLoading(true);
        setError("");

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

        setProject(fetchedProject);

        // ---------------------------------------------
        // Tasks
        // ---------------------------------------------

        const taskResponse = await apiClient.get("/tasks");

        const taskData =
          taskResponse.data?.data ??
          taskResponse.data;

        const fetchedTasks = Array.isArray(taskData)
          ? taskData
          : taskData?.tasks ?? [];

        const projectTasks = fetchedTasks.filter((task) => {
          const taskProjectId =
            task.project?._id ||
            task.project?.id ||
            task.project;

          return taskProjectId?.toString() === projectId;
        });

        setTasks(projectTasks);

        // ---------------------------------------------
        // Project activity
        // ---------------------------------------------

        const activityResponse = await apiClient.get(
          "/activities"
        );

        const activityData =
          activityResponse.data?.data ??
          activityResponse.data;

        const rawActivities =
          activityData?.activities?.activities ??
          activityData?.activities ??
          activityData ??
          [];

        const fetchedActivities = Array.isArray(rawActivities)
          ? rawActivities
          : [];

        setActivities(fetchedActivities);

        // ---------------------------------------------
        // Team members
        // ---------------------------------------------

        const teamId =
          fetchedProject?.team?._id ||
          fetchedProject?.team?.id ||
          fetchedProject?.team;

        if (teamId) {
          const memberResponse = await apiClient.get(
            `/teams/${teamId}/members`
          );

          const memberData =
            memberResponse.data?.data ??
            memberResponse.data;

          const fetchedMembers = Array.isArray(memberData)
            ? memberData
            : memberData?.members ?? [];

          setTeamMembers(fetchedMembers);
        }
      } catch (err) {
        console.error(
          "Failed to load project details:",
          err
        );

        setError(
          err.response?.data?.message ||
          "Failed to load project details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProjectDetails();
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
    return activities
      .filter((activity) => {
        const activityProjectId =
          activity.entityId?._id ||
          activity.entityId?.id ||
          activity.entityId;

        return (
          activityProjectId?.toString() ===
          projectId.toString()
        );
      })
      .sort((a, b) => {
        return (
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
        );
      })
      .slice(0, 5);
  }, [activities, projectId]);
  const currentUserMembership = teamMembers.find((member) => {
    const memberUserId =
      member.user?._id || member.user?.id || member.user;

    return memberUserId?.toString() === user?.id?.toString();
  });

  const projectOwnerId =
    project?.owner?._id || project?.owner?.id || project?.owner;

  const canEditProject =
    projectOwnerId?.toString() === user?.id?.toString() ||
    ["OWNER", "ADMIN"].includes(currentUserMembership?.role);
   console.log("User ID:", user?._id || user?.id);
console.log("Project owner:", projectOwnerId);
console.log("Team members:", teamMembers);
console.log("Current membership:", currentUserMembership);
console.log("Can edit:", canEditProject);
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
    return (
      <div className="max-w-4xl mx-auto py-12">
        <EmptyState
          icon={AlertCircle}
          title="Project Not Found"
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
  const team = project.team || null;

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
          !project.archivedAt && (
            <>
              <Link
                to="/tasks"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Link>
              {canEditProject && (
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gray-400 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-gray-500"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit Project
                </button>
              )}
            </>

          )
        }
      />

      {/* Archived notice */}

      {project.archivedAt && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This project is archived. Its existing tasks
          and activity history are still preserved.
        </div>
      )}

      {/* Summary */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

        {/* Owner */}

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Project Owner
          </p>

          <div className="mt-3 flex items-center gap-3">
            <Avatar
              name={owner?.name || "Unknown"}
              initials={getInitials(owner?.name)}
              badgeColor={getAvatarColor(
                owner?._id || owner?.id
              )}
              size="sm"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                {owner?.name || "Unknown"}
              </p>

              <p className="truncate text-xs text-gray-500">
                {owner?.email || ""}
              </p>
            </div>
          </div>
        </div>

        {/* Team */}

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Team
          </p>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
              <Users className="h-4 w-4 text-indigo-600" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                {team?.name || "Unknown Team"}
              </p>

              <p className="text-xs text-gray-500">
                {teamMembers.length} active members
              </p>
            </div>
          </div>
        </div>

        {/* Due date */}

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Due Date
          </p>

          <div className="mt-3 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-600" />

            <p className="text-sm font-semibold text-gray-900">
              {formatDate(project.dueDate)}
            </p>
          </div>

          <p className="mt-1 text-xs text-gray-400">
            Created {formatDate(project.createdAt)}
          </p>
        </div>

        {/* Progress */}

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Completion
            </p>

            <span className="text-sm font-bold text-gray-900">
              {progress}%
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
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

          <p className="mt-2 text-xs text-gray-400">
            {completedTasks.length} of {tasks.length} tasks completed
          </p>
        </div>
      </div>

      {/* Main content */}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* Tasks */}

        <div className="space-y-5 lg:col-span-2">

          {/* Task statistics */}

          <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-gray-200 bg-white">

            <div className="border-r border-gray-100 p-4 text-center">
              <p className="text-xs text-gray-500">
                To Do
              </p>

              <p className="mt-1 text-xl font-bold text-gray-800">
                {todoTasks.length}
              </p>
            </div>

            <div className="border-r border-gray-100 p-4 text-center">
              <p className="text-xs text-amber-600">
                In Progress
              </p>

              <p className="mt-1 text-xl font-bold text-amber-700">
                {inProgressTasks.length}
              </p>
            </div>

            <div className="p-4 text-center">
              <p className="text-xs text-emerald-600">
                Completed
              </p>

              <p className="mt-1 text-xl font-bold text-emerald-700">
                {completedTasks.length}
              </p>
            </div>
          </div>

          {/* Project tasks */}

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Project Tasks
                </h3>

                <p className="mt-0.5 text-xs text-gray-500">
                  {tasks.length} active task
                  {tasks.length !== 1 ? "s" : ""}
                </p>
              </div>

              <Link
                to="/tasks"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Task Board →
              </Link>
            </div>

            {tasks.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-gray-700">
                  No tasks yet
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Create a task to start tracking work
                  on this project.
                </p>

                {!project.archivedAt && (
                  <Link
                    to="/tasks"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Task
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">

                {tasks.map((task) => {
                  const assignee = task.assignedTo || null;

                  return (
                    <div
                      key={task._id || task.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-gray-50"
                    >
                      <div className="min-w-0 flex-1">

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/tasks/${task._id || task.id}`}
                            className="truncate text-sm font-semibold text-gray-900 hover:text-indigo-600"
                          >
                            {task.name}
                          </Link>

                          <PriorityBadge
                            priority={task.priority}
                          />
                        </div>

                        <p className="mt-1 line-clamp-1 text-xs text-gray-500">
                          {task.description || "No description"}
                        </p>

                        <div className="mt-2 text-[11px] text-gray-400">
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
                            initials={getInitials(assignee.name)}
                            badgeColor={getAvatarColor(
                              assignee._id || assignee.id
                            )}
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

          <div className="rounded-xl border border-gray-200 bg-white">

            <div className="border-b border-gray-100 px-5 py-4">
              <h3 className="text-sm font-bold text-gray-900">
                Recent Project Activity
              </h3>

              <p className="mt-0.5 text-xs text-gray-500">
                Latest updates on this project
              </p>
            </div>

            {recentActivities.length === 0 ? (
              <div className="p-8 text-center">
                <Clock3 className="mx-auto h-5 w-5 text-gray-300" />

                <p className="mt-2 text-xs text-gray-400">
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
                        initials={getInitials(actor?.name)}
                        badgeColor={getAvatarColor(
                          actor?._id || actor?.id
                        )}
                        size="xs"
                      />

                      <div className="min-w-0">
                        <p className="text-xs leading-5 text-gray-700">
                          <span className="font-semibold text-gray-900">
                            {actor?.name || "Unknown"}
                          </span>{" "}

                          {activity.action}
                        </p>

                        <p className="mt-1 text-[11px] text-gray-400">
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

          <div className="rounded-xl border border-gray-200 bg-white">

            <div className="border-b border-gray-100 px-5 py-4">
              <h3 className="text-sm font-bold text-gray-900">
                Team Members
              </h3>

              <p className="mt-0.5 text-xs text-gray-500">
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
                    className="flex items-center justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">

                      <Avatar
                        name={user?.name || "Unknown"}
                        initials={getInitials(user?.name)}
                        badgeColor={getAvatarColor(
                          user?._id || user?.id
                        )}
                        size="xs"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-gray-900">
                          {user?.name || "Unknown"}
                        </p>

                        <p className="text-[11px] text-gray-400">
                          {member.role}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Project"
        description="Update your project details."
      >
        <ProjectForm
          initialData={project}
          onSubmit={handleUpdateProject}
          onCancel={() => setIsEditModalOpen(false)}
          submitLabel="Save Changes"
          isSubmitting={isUpdating}
        />
      </Modal>
    </div>
  );
};

export default ProjectDetails;