import { useState, useEffect } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  Calendar,
  MessageSquare,
  Send,
  Archive,
  CheckCircle2,
  FolderKanban,
  User,
  AlertCircle,
  Users,
  Trash2,
} from "lucide-react";
import apiClient from "../api/client";

import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import StatusBadge from "../components/ui/StatusBadge";
import PriorityBadge from "../components/ui/PriorityBadge";
import Avatar from "../components/ui/Avatar";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";

const avatarColors = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
];

const getInitials = (name = "") => {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "U";
};

const getAvatarColor = (userId = "") => {
  const str = userId ? userId.toString() : "user";
  const index = str
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return avatarColors[index % avatarColors.length];
};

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
  const location = useLocation();

  const [task, setTask] = useState(location.state?.task || null);
  const [comments, setComments] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [team, setTeam] = useState(null);

  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");

  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [loading, setLoading] = useState(!location.state?.task);
  const [notFound, setNotFound] = useState(false);

  // -------------------------------------------------------
  // Toast
  // -------------------------------------------------------
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage("");
    }, 3500);
  };

  // -------------------------------------------------------
  // Load Task, Comments, and Current User
  // -------------------------------------------------------
  useEffect(() => {
    let isMounted = true;

    const loadTaskData = async () => {
      try {
        setLoading(true);
        setNotFound(false);

        const [meRes, taskRes, commentsRes] = await Promise.allSettled([
          apiClient.get("/auth/me"),
          apiClient.get(`/tasks/${taskId}`),
          apiClient.get(`/comments/${taskId}`),
        ]);

        if (!isMounted) return;

        if (meRes.status === "fulfilled" && meRes.value?.data?.user) {
          setCurrentUser(meRes.value.data.user);
        }

        if (taskRes.status === "fulfilled") {
          const taskData = taskRes.value?.data?.task ?? taskRes.value?.data;
          setTask(taskData);

          // If project team is an ID or populated object
          const teamInfo = taskData?.project?.team;
          if (teamInfo && typeof teamInfo === "object" && teamInfo.name) {
            setTeam(teamInfo);
          } else if (teamInfo) {
            apiClient
              .get(`/teams/${teamInfo}`)
              .then((res) => {
                if (isMounted) setTeam(res.data?.team || res.data);
              })
              .catch(() => { });
          }
        } else {
          setNotFound(true);
        }

        if (commentsRes.status === "fulfilled") {
          const commentsData =
            commentsRes.value?.data?.comments ?? commentsRes.value?.data ?? [];
          setComments(Array.isArray(commentsData) ? commentsData : []);
        }
      } catch (err) {
        console.error("Failed to load task details:", err);
        if (isMounted) setNotFound(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadTaskData();
    return () => {
      isMounted = false;
    };
  }, [taskId]);

  // -------------------------------------------------------
  // Status change
  // -------------------------------------------------------
  const handleStatusChange = async (newStatus) => {
    try {
      setTask((prev) => ({ ...prev, status: newStatus }));
      await apiClient.patch(`/tasks/${taskId}`, { status: newStatus });
      showToast(`Task status updated to ${newStatus}.`);
    } catch (err) {
      showToast(err.message || "Failed to update status.");
    }
  };

  // -------------------------------------------------------
  // Priority change
  // -------------------------------------------------------
  const handlePriorityChange = async (newPriority) => {
    try {
      setTask((prev) => ({ ...prev, priority: newPriority }));
      await apiClient.patch(`/tasks/${taskId}`, { priority: newPriority });
      showToast(`Task priority updated to ${newPriority}.`);
    } catch (err) {
      showToast(err.message || "Failed to update priority.");
    }
  };

  // -------------------------------------------------------
  // Add comment
  // -------------------------------------------------------
  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = commentInput.trim();
    if (!text) return;

    try {
      const res = await apiClient.post("/comments", { taskId, text });
      const createdComment = res.data?.comment || res.data;

      // Ensure author details are present on the new comment
      const commentWithAuthor = {
        ...createdComment,
        id: createdComment._id || createdComment.id,
        author: currentUser || createdComment.author,
      };

      setComments((prev) => [...prev, commentWithAuthor]);
      setCommentInput("");
      showToast("Comment posted.");
    } catch (err) {
      showToast(err.message || "Failed to post comment.");
    }
  };

  // -------------------------------------------------------
  // Delete comment
  // -------------------------------------------------------
  const handleDeleteComment = async (commentId) => {
    try {
      await apiClient.delete(`/comments/${commentId}`);
      setComments((prev) =>
        prev.filter((comment) => (comment._id || comment.id) !== commentId)
      );
      showToast("Comment deleted.");
    } catch (err) {
      showToast(err.message || "Failed to delete comment.");
    }
  };

  const handleEditComment = async (commentId) => {
    const text = editCommentText.trim();

    if (!text) return;

    try {
      const res = await apiClient.patch(`/comments/${commentId}`, {
        text,
      });

      const updatedComment =
        res.data?.updatedComment || res.data?.comment || res.data;

      setComments((prev) =>
        prev.map((comment) =>
          (comment._id || comment.id) === commentId
            ? {
              ...comment,
              ...updatedComment,
              text,
            }
            : comment
        )
      );

      setEditingCommentId(null);
      setEditCommentText("");

      showToast("Comment updated.");
    } catch (err) {
      showToast(err.message || "Failed to update comment.");
    }
  };

  // -------------------------------------------------------
  // Archive task
  // -------------------------------------------------------
  const handleArchiveTask = async () => {
    try {
      await apiClient.delete(`/tasks/${taskId}`);
      setIsArchiveDialogOpen(false);
      showToast(`Task "${task?.name}" archived.`);

      setTimeout(() => {
        navigate("/tasks");
      }, 1000);
    } catch (err) {
      showToast(err.message || "Failed to archive task.");
    }
  };

  if (loading) {
    return (
      <PageLoader message="Loading task details..." />
    );
  }

  if (notFound || !task) {
    return (
      <div className="mx-auto max-w-4xl py-12">
        <EmptyState
          icon={AlertCircle}
          title="Task Not Found"
          description={`No task with identifier "${taskId}" exists in TeamFlow.`}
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
      {/* TOAST */}
      {toastMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800 shadow-xs">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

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
          <button
            type="button"
            onClick={() => setIsArchiveDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <Archive className="h-3.5 w-3.5 text-gray-500" />
            <span>Archive Task</span>
          </button>
        }
      />

      {/* TEAM / PROJECT CONTEXT */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Team */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Users className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                Team
              </p>
              <p className="truncate text-sm font-semibold text-gray-900">
                {team?.name || (typeof project?.team === "object" && project.team?.name) || "Team workspace"}
              </p>
            </div>
          </div>
        </div>

        {/* Project */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FolderKanban className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                Project
              </p>

              {project ? (
                <Link
                  to={`/projects/${project._id || project.id}`}
                  className="block truncate text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                >
                  {project.name}
                </Link>
              ) : (
                <p className="text-sm text-gray-400">No project</p>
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
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900">
              Task Description
            </h3>

            {task.description ? (
              <p className="whitespace-pre-line text-xs leading-relaxed text-gray-700">
                {task.description}
              </p>
            ) : (
              <p className="text-xs italic text-gray-400">
                No description provided.
              </p>
            )}
          </div>

          {/* Discussion */}
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-gray-900">
                  Discussion ({comments.length})
                </h3>
              </div>
            </div>

            {/* Comment list */}
            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="py-4 text-center text-xs text-gray-400">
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
                        className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3.5"
                      >
                        <Avatar
                          name={authorObj.name || "User"}
                          initials={getInitials(authorObj.name || "U")}
                          badgeColor={getAvatarColor(commentAuthorId)}
                          size="sm"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-xs font-bold text-gray-900">
                              {authorObj.name || "User"}
                            </span>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-gray-400">
                                {formatDateTime(comment.createdAt)}
                              </span>

                              {isOwnComment && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCommentId(cId);
                                      setEditCommentText(comment.text);
                                    }}
                                    className="cursor-pointer p-0.5 text-[11px] font-medium text-gray-400 transition hover:text-indigo-600"
                                    title="Edit comment"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(cId)}
                                    className="cursor-pointer p-0.5 text-gray-400 transition hover:text-red-500"
                                    title="Delete comment"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {editingCommentId === cId ? (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={3}
                                value={editCommentText}
                                onChange={(e) => setEditCommentText(e.target.value)}
                                className="w-full rounded-lg border border-indigo-200 p-2.5 text-xs text-gray-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                              />

                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditCommentText("");
                                  }}
                                  className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-600 transition hover:bg-gray-100"
                                >
                                  Cancel
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleEditComment(cId)}
                                  disabled={!editCommentText.trim()}
                                  className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-gray-700">
                              {comment.text}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}

              {/* Comment form */}
              <form onSubmit={handleAddComment} className="border-t border-gray-100 pt-3">
                <div className="flex items-start gap-3">
                  <Avatar
                    name={currentUser?.name || "User"}
                    initials={getInitials(currentUser?.name || "U")}
                    badgeColor={getAvatarColor(currentUser?.id || "user")}
                    size="sm"
                  />

                  <div className="flex-1 space-y-2">
                    <textarea
                      rows={2}
                      placeholder="Add a comment, note, or update..."
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 p-3 text-xs text-gray-800 placeholder-gray-400 transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!commentInput.trim()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" />
                        <span>Post Comment</span>
                      </button>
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
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
            <h3 className="border-b border-gray-100 pb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
              Task Attributes
            </h3>

            {/* Status */}
            <div>
              <label
                htmlFor="status"
                className="mb-1 block text-xs font-medium text-gray-500"
              >
                Status
              </label>

              <select
                id="status"
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-900 focus:border-indigo-600 focus:outline-none"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            {/* Priority */}
            <div>
              <label
                htmlFor="priority"
                className="mb-1 block text-xs font-medium text-gray-500"
              >
                Priority
              </label>

              <select
                id="priority"
                value={task.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-900 focus:border-indigo-600 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>

            {/* Parent project */}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Parent Project
              </label>

              {project ? (
                <Link
                  to={`/projects/${project._id || project.id}`}
                  className="flex items-center gap-2 rounded-lg border border-gray-200/80 bg-gray-50 p-2 transition hover:bg-indigo-50"
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span className="truncate text-xs font-semibold text-indigo-900">
                    {project.name}
                  </span>
                </Link>
              ) : (
                <span className="text-xs text-gray-400">None</span>
              )}
            </div>

            {/* Assignee */}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Assigned Teammate
              </label>

              <div className="flex items-center gap-2.5 rounded-lg border border-gray-200/80 bg-gray-50 p-2">
                {assignee ? (
                  <>
                    <Avatar
                      name={assignee.name}
                      initials={getInitials(assignee.name)}
                      badgeColor={getAvatarColor(assignee._id || assignee.id)}
                      size="xs"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-gray-900">
                        {assignee.name}
                      </p>
                      <p className="truncate text-[10px] text-gray-400">
                        {assignee.email}
                      </p>
                    </div>
                  </>
                ) : (
                  <span className="text-xs text-gray-400">Unassigned</span>
                )}
              </div>
            </div>

            {/* Creator */}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Created By
              </label>

              <div className="flex items-center gap-2 text-xs text-gray-600">
                <User className="h-3.5 w-3.5 text-gray-400" />
                <span>{creator?.name || "Unknown"}</span>
              </div>
            </div>

            {/* Due date */}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-500">
                Due Date
              </label>

              <div
                className={`flex items-center gap-2 text-xs font-medium ${overdue ? "text-red-600" : "text-gray-800"
                  }`}
              >
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span>{formatDate(task.dueDate)}</span>

                {overdue && (
                  <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                    Overdue
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Task history */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
            <h3 className="border-b border-gray-100 pb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
              Task History
            </h3>

            <div className="mt-3 space-y-3 text-xs text-gray-500">
              {/* Created */}
              <div className="flex items-start gap-2">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                <div>
                  <p className="text-gray-800">
                    <span className="font-semibold">
                      {creator?.name || "Unknown"}
                    </span>{" "}
                    created this task
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {formatDateTime(task.createdAt)}
                  </p>
                </div>
              </div>

              {/* Assigned */}
              {assignee && (
                <div className="flex items-start gap-2">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-gray-800">
                      Assigned to{" "}
                      <span className="font-semibold">{assignee.name}</span>
                    </p>
                    <p className="text-[10px] text-gray-400">Task assignment</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ARCHIVE CONFIRMATION */}
      <ConfirmDialog
        isOpen={isArchiveDialogOpen}
        onClose={() => setIsArchiveDialogOpen(false)}
        onConfirm={handleArchiveTask}
        title="Archive Task"
        message={`Are you sure you want to archive "${task.name}"? It will be removed from the active backlog.`}
        confirmText="Archive Task"
        isDestructive={true}
      />
    </div>
  );
};

export default TaskDetails;