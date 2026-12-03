import { useState, useEffect, useMemo } from "react";
import {
  useParams,
  Link,
  useNavigate,
} from "react-router-dom";
import {
  Calendar,
  MessageSquare,
  Send,
  Archive,
  FolderKanban,
  User,
  AlertCircle,
  Users,
  Trash2,
  Edit,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { getInputClasses } from "../utils/uiClasses";

import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import StatusBadge from "../components/ui/StatusBadge";
import PriorityBadge from "../components/ui/PriorityBadge";
import Avatar from "../components/ui/Avatar";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import TaskForm from "../components/TaskForm";

const formatDate = (date) => {
  if (!date) return "No date";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "No date";

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const isOverdue = (date, status) => {
  if (!date || status === "COMPLETED") {
    return false;
  }
  return new Date(date) < new Date();
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const { user: currentUser } = useAuth();
  const [team, setTeam] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);

  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");

  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalError, setEditModalError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isUpdatingTask, setIsUpdatingTask] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [teamInfoError, setTeamInfoError] = useState("");
  const { showToast } = useToast();

  // -------------------------------------------------------
  // Load Task, Comments, Team, and Team Members from backend
  // -------------------------------------------------------
  useEffect(() => {
    let isMounted = true;

    const loadTaskData = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        setTeamInfoError("");
        setTeam(null);
        setTeamMembers([]);

        const [taskRes, commentsRes] = await Promise.allSettled([
          apiClient.get(`/tasks/${taskId}`),
          apiClient.get(`/comments/${taskId}`),
        ]);

        if (!isMounted) return;

        if (taskRes.status === "fulfilled") {
          const taskData = taskRes.value?.data?.task ?? taskRes.value?.data;
          setTask(taskData);

          const teamRef = taskData?.project?.team;
          const teamId =
            typeof teamRef === "object" && teamRef !== null
              ? teamRef._id || teamRef.id
              : teamRef;

          let resolvedTeam = null;
          if (teamRef && typeof teamRef === "object" && teamRef.archivedAt !== undefined) {
            resolvedTeam = teamRef;
            setTeam(teamRef);
          }

          if (teamId) {
            const needTeamFetch = !(teamRef && typeof teamRef === "object" && teamRef.archivedAt !== undefined);
            const [membersRes, teamRes] = await Promise.allSettled([
              apiClient.get(`/teams/${teamId}/members`),
              needTeamFetch ? apiClient.get(`/teams/${teamId}`) : Promise.resolve(null),
            ]);

            if (!isMounted) return;

            const teamFailures = [];

            if (membersRes.status === "fulfilled") {
              const membersData = membersRes.value?.data?.members ?? membersRes.value?.data ?? [];
              setTeamMembers(Array.isArray(membersData) ? membersData : []);
            } else {
              setTeamMembers([]);
              teamFailures.push(membersRes.reason?.message || "Failed to load team members.");
            }

            if (needTeamFetch) {
              if (teamRes.status === "fulfilled" && teamRes.value) {
                resolvedTeam = teamRes.value.data?.team || teamRes.value.data || null;
                setTeam(resolvedTeam);
              } else {
                setTeam(null);
                teamFailures.push(teamRes.reason?.message || "Failed to load team status.");
              }
            }

            if (teamFailures.length > 0 || !resolvedTeam) {
              setTeamInfoError(
                `${teamFailures.join(" • ") || "Team details are unavailable."} Actions and comments are disabled in read-only mode.`
              );
            }
          } else {
            setTeamInfoError("Team information is unavailable. Actions and comments are disabled in read-only mode.");
          }
        } else {
          setTask(null);
          setLoadError({
            status: taskRes.reason?.status || null,
            message: taskRes.reason?.message || "Failed to load task details.",
          });
        }

        if (commentsRes.status === "fulfilled") {
          const commentsData =
            commentsRes.value?.data?.comments ?? commentsRes.value?.data ?? [];
          setComments(Array.isArray(commentsData) ? commentsData : []);
        } else if (taskRes.status === "fulfilled") {
          setComments([]);
          showToast(
            "error",
            commentsRes.reason?.message || "Failed to load comments."
          );
        }
      } catch (err) {
        console.error("Failed to load task details:", err);
        if (isMounted) {
          setLoadError({
            status: err.status || null,
            message: err.message || "Failed to load task details.",
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadTaskData();
    return () => {
      isMounted = false;
    };
  }, [taskId, showToast]);

  const activeTeamMembers = useMemo(() => {
    return teamMembers
      .filter((member) => member.leftAt === null)
      .map((member) => {
        const userObj =
          typeof member.user === "object" && member.user !== null
            ? member.user
            : { _id: member.user, name: "Team Member", email: "" };
        return {
          ...member,
          user: {
            id: userObj._id || userObj.id,
            name: userObj.name || "Team Member",
            email: userObj.email || "",
          },
        };
      });
  }, [teamMembers]);

  const currentUserId = currentUser?.id || currentUser?._id;

  const currentUserMembership = useMemo(() => {
    if (!currentUserId) return null;
    return teamMembers.find((member) => {
      const memberUserId = member.user?._id || member.user?.id || member.user;
      return (
        memberUserId?.toString() === currentUserId.toString() &&
        member.leftAt === null
      );
    });
  }, [teamMembers, currentUserId]);

  const isTaskArchived = Boolean(task?.archivedAt);
  const isProjectArchived = Boolean(
    typeof task?.project === "object" && task?.project !== null && task.project.archivedAt
  );
  const isTeamArchived = Boolean(team?.archivedAt);
  const isReadOnly = isTaskArchived || isProjectArchived || isTeamArchived;

  const isTeamAdminOrOwner =
    Boolean(currentUserMembership) &&
    ["OWNER", "ADMIN"].includes(currentUserMembership.role);

  const creatorId = task?.createdBy?._id || task?.createdBy?.id || task?.createdBy;
  const assigneeId = task?.assignedTo?._id || task?.assignedTo?.id || task?.assignedTo;

  const hasVerifiedMembership = Boolean(team && currentUserMembership) && !teamInfoError;

  const canEditTask =
    hasVerifiedMembership &&
    !isReadOnly &&
    (
      isTeamAdminOrOwner ||
      (Boolean(currentUserId) &&
        (creatorId?.toString() === currentUserId.toString() ||
          assigneeId?.toString() === currentUserId.toString()))
    );

  const canUpdateStatusPriority = canEditTask;
  const canArchiveTask = hasVerifiedMembership && isTeamAdminOrOwner && !isReadOnly;
  const canComment = hasVerifiedMembership && !isReadOnly;

  // -------------------------------------------------------
  // Edit Task Modal submit
  // -------------------------------------------------------
  const handleUpdateTask = async (payload) => {
    if (!canEditTask || !task) return;

    const initialAssigneeId = assigneeId ? assigneeId.toString() : "";
    const submittedAssigneeId = payload.assignedTo ? payload.assignedTo.toString() : "";
    const assigneeIsActive =
      !submittedAssigneeId ||
      activeTeamMembers.some((m) => m.user.id.toString() === submittedAssigneeId);

    const patchBody = {
      name: payload.name,
      description: payload.description,
      status: payload.status,
      priority: payload.priority,
      dueDate: payload.dueDate,
    };
    if (submittedAssigneeId !== initialAssigneeId || assigneeIsActive) {
      patchBody.assignedTo = payload.assignedTo;
    }

    try {
      setIsSavingEdit(true);
      setEditModalError("");

      const res = await apiClient.patch(`/tasks/${taskId}`, patchBody);
      const updatedTask = res.data?.updatedTask ?? res.data?.task ?? res.data;

      setTask((prev) => ({
        ...prev,
        ...updatedTask,
      }));
      setIsEditModalOpen(false);
      setEditModalError("");
      showToast("success", "Task updated successfully.");
    } catch (err) {
      setEditModalError(err.message || "Failed to update task.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // -------------------------------------------------------
  // Status change
  // -------------------------------------------------------
  const handleStatusChange = async (newStatus) => {
    if (!canUpdateStatusPriority || !task || newStatus === task.status) return;

    try {
      setIsUpdatingTask(true);
      const res = await apiClient.patch(`/tasks/${taskId}`, { status: newStatus });
      const updatedTask = res.data?.updatedTask ?? res.data?.task;
      setTask((prev) => ({
        ...prev,
        ...(updatedTask ? { status: updatedTask.status } : { status: newStatus }),
      }));
      showToast("success", `Task status updated to ${newStatus}.`);
    } catch (err) {
      showToast("error", err.message || "Failed to update status.");
    } finally {
      setIsUpdatingTask(false);
    }
  };

  // -------------------------------------------------------
  // Priority change
  // -------------------------------------------------------
  const handlePriorityChange = async (newPriority) => {
    if (!canUpdateStatusPriority || !task || newPriority === task.priority) return;

    try {
      setIsUpdatingTask(true);
      const res = await apiClient.patch(`/tasks/${taskId}`, { priority: newPriority });
      const updatedTask = res.data?.updatedTask ?? res.data?.task;
      setTask((prev) => ({
        ...prev,
        ...(updatedTask ? { priority: updatedTask.priority } : { priority: newPriority }),
      }));
      showToast("success", `Task priority updated to ${newPriority}.`);
    } catch (err) {
      showToast("error", err.message || "Failed to update priority.");
    } finally {
      setIsUpdatingTask(false);
    }
  };

  // -------------------------------------------------------
  // Add comment
  // -------------------------------------------------------
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!canComment) return;

    const text = commentInput.trim();
    if (!text) return;

    try {
      const res = await apiClient.post("/comments", { taskId, text });
      const createdComment = res.data?.comment || res.data;

      // Preserve backend-populated author ({ _id, name, email }) with fallback
      const resolvedAuthor =
        typeof createdComment?.author === "object" && createdComment.author !== null
          ? createdComment.author
          : currentUser || createdComment?.author;

      const commentWithAuthor = {
        ...createdComment,
        id: createdComment._id || createdComment.id,
        author: resolvedAuthor,
      };

      setComments((prev) => [...prev, commentWithAuthor]);
      setCommentInput("");
      showToast("success", "Comment posted.");
    } catch (err) {
      showToast("error", err.message || "Failed to post comment.");
    }
  };

  // -------------------------------------------------------
  // Delete comment
  // -------------------------------------------------------
  const handleDeleteComment = async (commentId) => {
    if (!canComment) return;

    try {
      await apiClient.delete(`/comments/${commentId}`);
      setComments((prev) =>
        prev.filter((comment) => (comment._id || comment.id) !== commentId)
      );
      showToast("success", "Comment deleted.");
    } catch (err) {
      showToast("error", err.message || "Failed to delete comment.");
    }
  };

  const handleEditComment = async (commentId) => {
    if (!canComment) return;

    const text = editCommentText.trim();

    if (!text) return;

    try {
      const res = await apiClient.patch(`/comments/${commentId}`, {
        text,
      });

      const updatedComment =
        res.data?.updatedComment || res.data?.comment || res.data;

      setComments((prev) =>
        prev.map((comment) => {
          if ((comment._id || comment.id) !== commentId) return comment;
          const resolvedAuthor =
            typeof updatedComment?.author === "object" && updatedComment.author !== null
              ? updatedComment.author
              : comment.author;

          return {
            ...comment,
            ...updatedComment,
            author: resolvedAuthor,
            text: updatedComment?.text ?? text,
          };
        })
      );

      setEditingCommentId(null);
      setEditCommentText("");

      showToast("success", "Comment updated.");
    } catch (err) {
      showToast("error", err.message || "Failed to update comment.");
    }
  };

  // -------------------------------------------------------
  // Archive task
  // -------------------------------------------------------
  const handleArchiveTask = async () => {
    if (isReadOnly) return;

    try {
      await apiClient.delete(`/tasks/${taskId}`);
      setIsArchiveDialogOpen(false);
      showToast("success", `Task "${task?.name}" archived.`);

      setTimeout(() => {
        navigate("/tasks");
      }, 1000);
    } catch (err) {
      showToast("error", err.message || "Failed to archive task.");
    }
  };

  if (loading) {
    return (
      <PageLoader message="Loading task details..." />
    );
  }

  if (loadError || !task) {
    const isForbidden = loadError?.status === 403;
    const isNotFound = loadError?.status === 404 || !loadError;

    return (
      <div className="mx-auto max-w-4xl py-12">
        <EmptyState
          icon={AlertCircle}
          title={
            isForbidden
              ? "Access Denied"
              : isNotFound
                ? "Task Not Found"
                : "Unable to Load Task"
          }
          description={
            isForbidden
              ? loadError.message || "You do not have permission to view this task."
              : isNotFound
                ? loadError?.message || `No task with identifier "${taskId}" exists in TeamFlow.`
                : loadError.message
          }
          actionLabel="Back to Tasks"
          onAction={() => navigate("/tasks")}
        />
      </div>
    );
  }

  const project =
    typeof task.project === "object" && task.project !== null
      ? task.project
      : null;

  const assignee =
    typeof task.assignedTo === "object" && task.assignedTo !== null
      ? task.assignedTo
      : null;

  const creator =
    typeof task.createdBy === "object" && task.createdBy !== null
      ? task.createdBy
      : null;

  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <PageHeader
        title={task.name}
        description={
          project?.name
            ? `Deliverable under ${project.name}`
            : "TeamFlow task"
        }
        backTo="/tasks"
        backLabel="Back to Tasks"
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canEditTask && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditModalError("");
                  setIsEditModalOpen(true);
                }}
              >
                <Edit className="h-3.5 w-3.5 text-slate-500" />
                <span>Edit Task</span>
              </Button>
            )}
            {canArchiveTask && (
              <Button
                type="button"
                variant="destructiveOutline"
                size="sm"
                onClick={() => setIsArchiveDialogOpen(true)}
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Archive Task</span>
              </Button>
            )}
          </div>
        }
      />

      {teamInfoError && (
        <Alert variant="warning" message={teamInfoError} />
      )}

      {isReadOnly && (
        <Alert variant="warning">
          {isTeamArchived
            ? "This task belongs to an archived team and is read-only. Task details and comments remain visible, while editing, status, priority, archiving, and comment edits are disabled."
            : isProjectArchived
              ? "This task belongs to an archived project and is read-only. Task details and comments remain visible, while editing, status, priority, archiving, and comment edits are disabled until the project is restored."
              : "This task is archived and read-only."}
        </Alert>
      )}

      {/* TEAM / PROJECT CONTEXT */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Team */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Team
              </p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {team?.name || (typeof project?.team === "object" && project.team?.name) || "Team workspace"}
              </p>
            </div>
          </div>
        </div>

        {/* Project */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FolderKanban className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Project
              </p>

              {project ? (
                <Link
                  to={`/projects/${project._id || project.id}`}
                  className="block truncate rounded-sm text-sm font-semibold text-indigo-600 hover:text-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  {project.name}
                </Link>
              ) : (
                <p className="text-sm text-slate-500">No project</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* MAIN CONTENT */}
        <div className="space-y-6 lg:col-span-2">
          {/* Description */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Task Description
            </h3>

            {task.description ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {task.description}
              </p>
            ) : (
              <p className="text-sm italic text-slate-500">
                No description provided.
              </p>
            )}
          </div>

          {/* Discussion */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Discussion ({comments.length})
                </h3>
              </div>
            </div>

            {/* Comment list */}
            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  No comments yet. Start the conversation below.
                </p>
              ) : (
                comments
                  .filter((comment) => comment.deletedAt === null)
                  .map((comment) => {
                    const cId = comment._id || comment.id;
                    const authorObj =
                      typeof comment.author === "object" && comment.author !== null
                        ? comment.author
                        : { name: "User", email: "" };

                    const currentUserId = currentUser?.id || currentUser?._id;
                    const commentAuthorId =
                      comment.author?._id || comment.author?.id || comment.author;

                    const isOwnComment =
                      commentAuthorId?.toString() === currentUserId?.toString();

                    return (
                      <div
                        key={cId}
                        className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <Avatar
                          name={authorObj.name || "User"}
                          colorKey={commentAuthorId || authorObj.name}
                          size="sm"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-xs font-bold text-slate-900">
                              {authorObj.name || "User"}
                            </span>

                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-500">
                                {formatDateTime(comment.createdAt)}
                              </span>

                              {isOwnComment && canComment && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(cId);
                                      setEditCommentText(comment.text);
                                    }}
                                    className="cursor-pointer rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                                    title="Edit comment"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(cId)}
                                    aria-label="Delete comment"
                                    className="cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                                    title="Delete comment"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {editingCommentId === cId && canComment ? (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={3}
                                aria-label="Edit comment"
                                value={editCommentText}
                                onChange={(e) => setEditCommentText(e.target.value)}
                                className={getInputClasses({
                                  className: "resize-none border-indigo-200 text-sm",
                                })}
                              />

                              <div className="flex justify-end gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditCommentText("");
                                  }}
                                >
                                  Cancel
                                </Button>

                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleEditComment(cId)}
                                  disabled={!editCommentText.trim()}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                              {comment.text}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}

              {/* Comment form */}
              <form onSubmit={handleAddComment} className="border-t border-slate-100 pt-3">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={currentUser?.name || "User"}
                    colorKey={currentUser?.id || currentUser?._id || currentUser?.name || "user"}
                    size="sm"
                  />

                  <div className="flex-1 space-y-2">
                    <textarea
                      rows={2}
                      aria-label="Add a comment"
                      disabled={!canComment}
                      placeholder={
                        isReadOnly
                          ? "Comments are disabled while this task, project, or team is archived."
                          : teamInfoError
                            ? "Comments are disabled because team permissions could not be verified."
                            : !currentUserMembership
                              ? "Only active team members can add comments."
                              : "Add a comment, note, or update..."
                      }
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      className={getInputClasses({
                        className:
                          "resize-none text-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                      })}
                    />

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={!canComment || !commentInput.trim()}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Post Comment</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* SIDEBAR */}
        <div className="space-y-6">
          {/* Task attributes */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Task Attributes
            </h3>

            {/* Status */}
            <div>
              {canUpdateStatusPriority ? (
                <>
                  <label
                    htmlFor="status"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Status
                  </label>

                  <select
                    id="status"
                    disabled={isUpdatingTask}
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className={getInputClasses({
                      className:
                        "bg-slate-50 py-2 text-xs font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60",
                    })}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </>
              ) : (
                <>
                  <p className="mb-1 block text-xs font-medium text-slate-600">
                    Status
                  </p>
                  <div className="pt-0.5">
                    <StatusBadge status={task.status} />
                  </div>
                </>
              )}
            </div>

            {/* Priority */}
            <div>
              {canUpdateStatusPriority ? (
                <>
                  <label
                    htmlFor="priority"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Priority
                  </label>

                  <select
                    id="priority"
                    disabled={isUpdatingTask}
                    value={task.priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                    className={getInputClasses({
                      className:
                        "bg-slate-50 py-2 text-xs font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60",
                    })}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </>
              ) : (
                <>
                  <p className="mb-1 block text-xs font-medium text-slate-600">
                    Priority
                  </p>
                  <div className="pt-0.5">
                    <PriorityBadge priority={task.priority} />
                  </div>
                </>
              )}
            </div>

            {/* Parent project */}
            <div>
              <p className="mb-1 block text-xs font-medium text-slate-600">
                Parent Project
              </p>

              {project ? (
                <Link
                  to={`/projects/${project._id || project.id}`}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span className="truncate text-xs font-semibold text-indigo-900">
                    {project.name}
                  </span>
                </Link>
              ) : (
                <span className="text-xs text-slate-500">None</span>
              )}
            </div>

            {/* Assignee */}
            <div>
              <p className="mb-1 block text-xs font-medium text-slate-600">
                Assigned Teammate
              </p>

              <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                {assignee ? (
                  <>
                    <Avatar
                      name={assignee.name}
                      colorKey={assignee._id || assignee.id || assignee.name}
                      size="xs"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {assignee.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {assignee.email}
                      </p>
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">Unassigned</span>
                )}
              </div>
            </div>

            {/* Creator */}
            <div>
              <p className="mb-1 block text-xs font-medium text-slate-600">
                Created By
              </p>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span>{creator?.name || "Unknown"}</span>
              </div>
            </div>

            {/* Due date */}
            <div>
              <p className="mb-1 block text-xs font-medium text-slate-600">
                Due Date
              </p>

              <div
                className={`flex items-center gap-2 text-xs font-medium ${overdue ? "text-red-600" : "text-slate-800"
                  }`}
              >
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>{formatDate(task.dueDate)}</span>

                {overdue && (
                  <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-600">
                    Overdue
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Task history */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="border-b border-slate-100 pb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Task History
            </h3>

            <div className="mt-3 space-y-3 text-xs text-slate-500">
              {/* Created */}
              <div className="flex items-start gap-2">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                <div>
                  <p className="text-slate-800">
                    <span className="font-semibold">
                      {creator?.name || "Unknown"}
                    </span>{" "}
                    created this task
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(task.createdAt)}
                  </p>
                </div>
              </div>

              {/* Assigned */}
              {assignee && (
                <div className="flex items-start gap-2">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-slate-800">
                      Assigned to{" "}
                      <span className="font-semibold">{assignee.name}</span>
                    </p>
                    <p className="text-xs text-slate-500">Task assignment</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* EDIT TASK MODAL */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditModalError("");
        }}
        title="Edit Task"
        description="Update task details, status, priority, or assignee."
      >
        <TaskForm
          key={`${task._id || task.id}-${task.updatedAt || task.name}`}
          initialData={task}
          members={activeTeamMembers}
          onSubmit={handleUpdateTask}
          onCancel={() => {
            setIsEditModalOpen(false);
            setEditModalError("");
          }}
          submitLabel={isSavingEdit ? "Saving..." : "Save Changes"}
          isSubmitting={isSavingEdit}
          error={editModalError}
        />
      </Modal>

      {/* ARCHIVE CONFIRMATION */}
      <ConfirmDialog
        isOpen={isArchiveDialogOpen}
        onClose={() => setIsArchiveDialogOpen(false)}
        onConfirm={handleArchiveTask}
        title="Archive Task"
        message={`Are you sure you want to archive "${task.name}"? Its comments and activity history will be preserved.`}
        confirmText="Archive Task"
        isDestructive={true}
      />
    </div>
  );
};

export default TaskDetails;