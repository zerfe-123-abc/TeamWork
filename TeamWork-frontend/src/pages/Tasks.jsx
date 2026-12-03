import { useMemo, useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Users,
  Archive,
  ArchiveRestore,
  Edit,
} from "lucide-react";
import apiClient from "../api/client";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { getInputClasses } from "../utils/uiClasses";

import Alert from "../components/ui/Alert";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import PageHeader from "../components/ui/PageHeader";
import PageLoader from "../components/ui/PageLoader";
import PriorityBadge from "../components/ui/PriorityBadge";
import StatusBadge from "../components/ui/StatusBadge";
import TaskForm from "../components/TaskForm";

const ITEMS_PER_PAGE = 5;

const fetchPaginatedTeamTasks = async ({
  teamId,
  viewMode,
  page,
  search,
  status,
  priority,
  assignedTo,
  sortBy,
}) => {
  const params = new URLSearchParams();
  params.set("teamId", teamId);
  params.set("page", String(page));
  params.set("limit", String(ITEMS_PER_PAGE));

  if (viewMode === "archived") {
    params.set("archived", "true");
  }
  if (search) {
    params.set("search", search);
  }
  if (status !== "ALL") {
    params.set("status", status);
  }
  if (priority !== "ALL") {
    params.set("priority", priority);
  }
  if (assignedTo !== "ALL") {
    params.set("assignedTo", assignedTo);
  }
  if (sortBy) {
    params.set("sortBy", sortBy);
    params.set("order", sortBy === "createdAt" ? "desc" : "asc");
  }

  const res = await apiClient.get(`/tasks?${params.toString()}`);
  const fetchedTasks = res?.data?.tasks ?? res?.data ?? [];
  const normalizedTasks = Array.isArray(fetchedTasks) ? fetchedTasks : [];
  const serverPagination = res?.data?.pagination;

  return {
    tasks: normalizedTasks,
    pagination: serverPagination
      ? {
          page: serverPagination.page ?? page,
          limit: serverPagination.limit ?? ITEMS_PER_PAGE,
          total: serverPagination.total ?? normalizedTasks.length,
          totalPages: serverPagination.totalPages ?? 0,
        }
      : {
          page,
          limit: ITEMS_PER_PAGE,
          total: normalizedTasks.length,
          totalPages: normalizedTasks.length > 0 ? 1 : 0,
        },
  };
};


const formatDate = (date) => {
  if (!date) return "No date";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "No date";

  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const isOverdue = (date, status) => {
  if (!date || status === "COMPLETED") return false;
  return new Date(date) < new Date();
};


const Tasks = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [availableTeams, setAvailableTeams] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState(
    localStorage.getItem("selectedTeamId") || ""
  );
  const [viewMode, setViewMode] = useState("active"); // "active" | "archived"

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");

  const [sortBy, setSortBy] = useState("dueDate");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalError, setModalError] = useState("");
  const [taskToArchive, setTaskToArchive] = useState(null);
  const [taskToRestore, setTaskToRestore] = useState(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [tasksError, setTasksError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const latestTasksRequestIdRef = useRef(0);

  // -------------------------------------------------------
  // Initial load (teams and projects)
  // -------------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const [teamsRes, projectsRes] = await Promise.allSettled([
          apiClient.get("/teams"),
          apiClient.get("/projects"),
        ]);

        if (!isMounted) return;

        const errors = [];

        let teams = [];
        if (teamsRes.status === "fulfilled") {
          const payload = teamsRes.value?.data?.teams ?? teamsRes.value?.data ?? [];
          teams = Array.isArray(payload) ? payload : [];
        } else {
          errors.push(teamsRes.reason?.message || "Failed to load teams.");
        }
        setAvailableTeams(teams);

        let projects = [];
        if (projectsRes.status === "fulfilled") {
          const payload = projectsRes.value?.data?.projects ?? projectsRes.value?.data ?? [];
          projects = Array.isArray(payload) ? payload : [];
        } else {
          errors.push(projectsRes.reason?.message || "Failed to load projects.");
        }
        setProjectsList(projects);

        if (errors.length > 0) {
          setErrorMessage(errors.join(" • "));
        }

        if (teams.length > 0) {
          const savedTeamId = localStorage.getItem("selectedTeamId") || "";
          const exists = teams.some((t) => (t._id || t.id) === savedTeamId);
          const nextTeamId = exists ? savedTeamId : (teams[0]._id || teams[0].id);
          setSelectedTeamId(nextTeamId);
          localStorage.setItem("selectedTeamId", nextTeamId);
        } else {
          setSelectedTeamId("");
          localStorage.removeItem("selectedTeamId");
          setTasksList([]);
          setPagination({
            page: 1,
            limit: ITEMS_PER_PAGE,
            total: 0,
            totalPages: 0,
          });
        }
      } catch (err) {
        if (isMounted) {
          setErrorMessage(err.message || "Failed to load task board.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, []);

  // -------------------------------------------------------
  // Debounce search input & reset to page 1 cleanly
  // -------------------------------------------------------

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) {
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setCurrentPage(1);
    }, trimmed ? 200 : 0);

    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch]);

  // -------------------------------------------------------
  // Load team members when selectedTeamId changes
  // -------------------------------------------------------

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    let isMounted = true;

    const loadTeamMembers = async () => {
      try {
        setTeamMembers([]);
        const res = await apiClient.get(`/teams/${selectedTeamId}/members`);
        if (!isMounted) return;
        const membersPayload = res?.data?.members ?? res?.data ?? [];
        setTeamMembers(Array.isArray(membersPayload) ? membersPayload : []);
      } catch (err) {
        if (!isMounted) return;
        setTeamMembers([]);
        setErrorMessage(err.message || "Failed to load team members.");
      }
    };

    loadTeamMembers();
    return () => {
      isMounted = false;
    };
  }, [selectedTeamId]);

  // -------------------------------------------------------
  // Load paginated, server-filtered tasks for the active team
  // -------------------------------------------------------

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    const requestId = ++latestTasksRequestIdRef.current;
    let isCancelled = false;

    const loadTasks = async () => {
      let willRedirectPage = false;

      try {
        setTasksLoading(true);
        setTasksError("");

        const { tasks, pagination: nextPagination } = await fetchPaginatedTeamTasks({
          teamId: selectedTeamId,
          viewMode,
          page: currentPage,
          search: debouncedSearch,
          status: statusFilter,
          priority: priorityFilter,
          assignedTo: assigneeFilter,
          sortBy,
        });

        if (isCancelled || requestId !== latestTasksRequestIdRef.current) return;

        if (nextPagination.totalPages > 0 && currentPage > nextPagination.totalPages) {
          willRedirectPage = true;
          setCurrentPage(nextPagination.totalPages);
          return;
        }

        setTasksList(tasks);
        setPagination(nextPagination);
        setTasksError("");
      } catch (err) {
        if (isCancelled || requestId !== latestTasksRequestIdRef.current) return;
        setTasksList([]);
        setPagination({
          page: 1,
          limit: ITEMS_PER_PAGE,
          total: 0,
          totalPages: 0,
        });
        setTasksError(err.message || "Failed to load team tasks.");
      } finally {
        if (!isCancelled && requestId === latestTasksRequestIdRef.current && !willRedirectPage) {
          setTasksLoading(false);
        }
      }
    };

    loadTasks();

    return () => {
      isCancelled = true;
    };
  }, [
    selectedTeamId,
    viewMode,
    currentPage,
    debouncedSearch,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    sortBy,
  ]);

  const selectedTeam = useMemo(() => {
    return (
      availableTeams.find(
        (team) => (team._id || team.id) === selectedTeamId
      ) || null
    );
  }, [availableTeams, selectedTeamId]);

  const isTeamArchived = Boolean(selectedTeam?.archivedAt);

  // -------------------------------------------------------
  // Team projects (active only for creating tasks)
  // -------------------------------------------------------

  const availableProjects = useMemo(() => {
    return projectsList.filter((project) => {
      const pTeamId =
        project.team?._id || project.team?.id || project.team;
      return (
        pTeamId?.toString() === selectedTeamId?.toString() &&
        project.archivedAt === null
      );
    });
  }, [projectsList, selectedTeamId]);

  // -------------------------------------------------------
  // Active members of selected team
  // -------------------------------------------------------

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

  // -------------------------------------------------------
  // Current user's membership & task permissions
  // -------------------------------------------------------

  const currentUserId = currentUser?.id || currentUser?._id;

  const currentUserMembership = useMemo(() => {
    if (!currentUserId) return null;
    return teamMembers.find((member) => {
      const memberUserId =
        member.user?._id || member.user?.id || member.user;
      return (
        memberUserId?.toString() === currentUserId?.toString() &&
        member.leftAt === null
      );
    });
  }, [teamMembers, currentUserId]);

  const currentTeamRole =
    selectedTeam?.myRole || selectedTeam?.role || currentUserMembership?.role || "MEMBER";
  const isTeamAdminOrOwner =
    Boolean(currentUserMembership) && ["OWNER", "ADMIN"].includes(currentTeamRole);
  const canCreateTask = Boolean(currentUserMembership) && !isTeamArchived;

  const isParentProjectArchived = (task) => {
    if (typeof task.project === "object" && task.project !== null && task.project.archivedAt !== undefined) {
      return Boolean(task.project.archivedAt);
    }
    const taskProjectId = task.project?._id || task.project?.id || task.project;
    const matched = projectsList.find(
      (p) => (p._id || p.id)?.toString() === taskProjectId?.toString()
    );
    return Boolean(matched?.archivedAt);
  };

  const canManageTaskLifecycle = (task) =>
    isTeamAdminOrOwner && !isTeamArchived && !isParentProjectArchived(task);

  const canEditTask = (task) => {
    if (!currentUserMembership || isTeamArchived || isParentProjectArchived(task) || task.archivedAt) {
      return false;
    }
    if (isTeamAdminOrOwner) return true;
    const creatorId = task.createdBy?._id || task.createdBy?.id || task.createdBy;
    const assigneeId = task.assignedTo?._id || task.assignedTo?.id || task.assignedTo;
    return Boolean(
      currentUserId &&
      (creatorId?.toString() === currentUserId.toString() ||
        assigneeId?.toString() === currentUserId.toString())
    );
  };

  // -------------------------------------------------------
  // Change selected team
  // -------------------------------------------------------

  const handleTeamChange = (teamId) => {
    setSelectedTeamId(teamId);
    localStorage.setItem("selectedTeamId", teamId);

    // Reset filters, pagination, and previous team's tasks immediately
    setSearchQuery("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setAssigneeFilter("ALL");
    setCurrentPage(1);
    setTasksList([]);
    setPagination({
      page: 1,
      limit: ITEMS_PER_PAGE,
      total: 0,
      totalPages: 0,
    });
    setErrorMessage("");
    setTasksError("");
  };

  const totalTasks = pagination.total ?? tasksList.length;
  const totalPages = pagination.totalPages ?? 0;
  const safeCurrentPage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;

  // -------------------------------------------------------
  // Create, Edit, Archive & Restore tasks
  // -------------------------------------------------------

  const refreshTeamTasks = async (pageOverride = currentPage) => {
    if (!selectedTeamId) return;

    const requestId = ++latestTasksRequestIdRef.current;
    let willRedirectPage = false;

    try {
      setTasksLoading(true);
      setTasksError("");

      const { tasks, pagination: nextPagination } = await fetchPaginatedTeamTasks({
        teamId: selectedTeamId,
        viewMode,
        page: pageOverride,
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        assignedTo: assigneeFilter,
        sortBy,
      });

      if (requestId !== latestTasksRequestIdRef.current) return;

      if (nextPagination.totalPages > 0 && pageOverride > nextPagination.totalPages) {
        willRedirectPage = true;
        setCurrentPage(nextPagination.totalPages);
        return;
      }

      setTasksList(tasks);
      setPagination(nextPagination);
      setTasksError("");
    } catch (err) {
      if (requestId !== latestTasksRequestIdRef.current) return;
      setTasksError(err.message || "Failed to refresh team tasks.");
    } finally {
      if (requestId === latestTasksRequestIdRef.current && !willRedirectPage) {
        setTasksLoading(false);
      }
    }
  };

  const handleCreateTask = async (payload) => {
    if (!canCreateTask) {
      setModalError(
        isTeamArchived
          ? "Archived teams are read-only."
          : "You must be an active member of this team."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setModalError("");

      await apiClient.post("/tasks", payload);

      setIsCreateModalOpen(false);
      setModalError("");
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        await refreshTeamTasks(1);
      }
      showToast("success", "Task created successfully.");
    } catch (err) {
      setModalError(err.message || "Failed to create task.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateTask = async (payload) => {
    if (!editingTask) return;

    const editId = editingTask._id || editingTask.id;
    const initialAssigneeId = (
      editingTask.assignedTo?._id ||
      editingTask.assignedTo?.id ||
      editingTask.assignedTo ||
      ""
    ).toString();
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
      setIsSubmitting(true);
      setModalError("");

      await apiClient.patch(`/tasks/${editId}`, patchBody);
      await refreshTeamTasks();

      setEditingTask(null);
      setModalError("");
      showToast("success", "Task updated successfully.");
    } catch (err) {
      setModalError(err.message || "Failed to update task.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmArchiveTask = async () => {
    if (!taskToArchive) return;
    const targetId = taskToArchive._id || taskToArchive.id;

    try {
      await apiClient.delete(`/tasks/${targetId}`);
      await refreshTeamTasks();
      showToast("success", `Task "${taskToArchive.name}" archived.`);
    } catch (err) {
      showToast("error", err.message || "Failed to archive task.");
    } finally {
      setTaskToArchive(null);
    }
  };

  const handleConfirmRestoreTask = async () => {
    if (!taskToRestore) return;
    const targetId = taskToRestore._id || taskToRestore.id;

    try {
      const res = await apiClient.patch(`/tasks/${targetId}/restore`);
      await refreshTeamTasks();
      showToast("success", res?.message || `Task "${taskToRestore.name}" restored.`);
    } catch (err) {
      showToast("error", err.message || "Failed to restore task.");
    } finally {
      setTaskToRestore(null);
    }
  };

  // -------------------------------------------------------
  // Open create modal
  // -------------------------------------------------------

  const openCreateModal = () => {
    if (!canCreateTask) {
      showToast(
        "error",
        isTeamArchived
          ? "Cannot create tasks in an archived team."
          : "You must be an active team member to create tasks."
      );
      return;
    }

    setModalError("");
    setIsCreateModalOpen(true);
  };

  if (loading) {
    return (
      <PageLoader message="Loading tasks..." />
    );
  }

  return (
    <div className="space-y-6">
      {(errorMessage || tasksError) && (
        <Alert
          variant="error"
          message={[errorMessage, tasksError].filter(Boolean).join(" • ")}
        />
      )}

      {/* HEADER */}
      <PageHeader
        title="Tasks"
        description="Manage tasks across your team projects."
        className="mb-2"
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={openCreateModal}
            disabled={!canCreateTask}
            title={
              isTeamArchived
                ? "Archived teams are read-only"
                : !selectedTeamId
                  ? "Select a team first"
                  : "Create Task"
            }
          >
            <span className="inline-flex items-center gap-2">
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Create Task</span>
            </span>
          </Button>
        }
      />

      {availableTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams yet"
          description="Create a new team or accept a team invitation to start managing tasks."
          actionLabel="Go to Teams"
          onAction={() => navigate("/team")}
        />
      ) : (
        <>
          {isTeamArchived && (
            <Alert variant="warning">
              This team is archived and read-only. Tasks remain visible, while creating, editing, archiving, and restoring tasks are disabled.
            </Alert>
          )}

          {/* TEAM SELECTOR */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Users className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Current team
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedTeam?.name || "No team selected"}
                  </p>
                </div>
              </div>

              <select
                aria-label="Select team"
                value={selectedTeamId || ""}
                onChange={(e) => handleTeamChange(e.target.value)}
                className={getInputClasses({ className: "sm:w-auto sm:min-w-[200px]" })}
              >
                {availableTeams.map((team) => {
                  const tId = team._id || team.id;
                  return (
                    <option key={tId} value={tId}>
                      {team.name}{team.archivedAt ? " (Archived)" : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search tasks"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className={getInputClasses({ className: "pl-9" })}
            />
          </div>

          {/* Status */}
          <div className="relative">
            <Filter
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
              aria-hidden="true"
            />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className={getInputClasses({ className: "appearance-none pl-9" })}
            >
              <option value="ALL">All statuses</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {/* Priority */}
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={getInputClasses()}
          >
            <option value="ALL">All priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>

          {/* Assignee */}
          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={getInputClasses()}
          >
            <option value="ALL">All assignees</option>
            {activeTeamMembers.map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
          <label htmlFor="tasks-sort-by" className="font-medium">
            Sort by
          </label>
          <select
            id="tasks-sort-by"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          >
            <option value="dueDate">Due Date</option>
            <option value="createdAt">Date Created</option>
            <option value="name">Name</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {/* TASK SUMMARY + ACTIVE / ARCHIVED SWITCH */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-5 w-5 text-indigo-600" strokeWidth={2} aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            {selectedTeam?.name || "Team"} {viewMode === "archived" ? "archived tasks" : "tasks"}
          </h2>
          {!tasksLoading && (
            <span className="text-sm text-slate-600">
              ({totalTasks} {totalTasks === 1 ? "task" : "tasks"})
            </span>
          )}
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-medium self-start sm:self-auto shadow-xs">
          <button
            type="button"
            onClick={() => {
              setViewMode("active");
              setCurrentPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer ${
              viewMode === "active"
                ? "bg-indigo-50 font-semibold text-indigo-700"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Active Tasks
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode("archived");
              setCurrentPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer ${
              viewMode === "archived"
                ? "bg-amber-50 font-semibold text-amber-800"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Archived Tasks
          </button>
        </div>
      </div>

      {/* TASK LIST */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {tasksLoading ? (
          <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Loading team tasks">
            {[1, 2, 3].map((row) => (
              <div key={row} className="animate-pulse p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 space-y-2.5">
                    <div className="h-4 w-56 rounded bg-slate-200" />
                    <div className="h-3 w-80 max-w-full rounded bg-slate-100" />
                    <div className="flex gap-2 pt-1">
                      <div className="h-5 w-20 rounded-full bg-slate-100" />
                      <div className="h-5 w-16 rounded-full bg-slate-100" />
                    </div>
                  </div>
                  <div className="hidden h-8 w-28 rounded-lg bg-slate-100 sm:block" />
                </div>
              </div>
            ))}
          </div>
        ) : tasksList.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={viewMode === "archived" ? "No archived tasks found" : "No tasks found"}
            description={
              viewMode === "archived"
                ? "Archived tasks for this team will appear here."
                : "Try changing your filters or create a new task."
            }
            className="border-0 rounded-none"
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {tasksList.map((task) => {
              const taskId = task._id || task.id;
              const isTaskArchived = Boolean(task.archivedAt);
              const projectArchived = isParentProjectArchived(task);
              const editable = canEditTask(task);
              const lifecycleAllowed = canManageTaskLifecycle(task);

              const taskProjectId =
                task.project?._id || task.project?.id || task.project;
              const project = task.project?.name
                ? task.project
                : projectsList.find(
                    (p) => (p._id || p.id)?.toString() === taskProjectId?.toString()
                  );

              const assigneeId =
                task.assignedTo?._id || task.assignedTo?.id || task.assignedTo;
              const assignee =
                typeof task.assignedTo === "object" && task.assignedTo !== null && task.assignedTo.name
                  ? task.assignedTo
                  : activeTeamMembers.find(
                      (m) => m.user?.id?.toString() === assigneeId?.toString()
                    )?.user;

              const overdue = !isTaskArchived && isOverdue(task.dueDate, task.status);

              return (
                <div
                  key={taskId}
                  className={`p-5 transition hover:bg-slate-50/80 ${isTaskArchived ? "bg-amber-50/25" : ""}`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Task information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-3">
                        <div
                          aria-hidden="true"
                          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                            isTaskArchived
                              ? "bg-amber-500"
                              : task.status === "COMPLETED"
                                ? "bg-emerald-500"
                                : task.status === "IN_PROGRESS"
                                  ? "bg-indigo-600"
                                  : "bg-slate-300"
                          }`}
                        />

                        <div className="min-w-0 flex-1">
                          {isTaskArchived ? (
                            <span className="text-sm font-semibold text-slate-800">
                              {task.name}
                            </span>
                          ) : (
                            <Link
                              to={`/tasks/${taskId}`}
                              className="rounded text-sm font-semibold text-slate-900 transition hover:text-indigo-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                            >
                              {task.name}
                            </Link>
                          )}

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {isTaskArchived && <StatusBadge status="ARCHIVED" />}

                            {/* Project */}
                            {project && (
                              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                {project.name}{projectArchived ? " (Archived)" : ""}
                              </span>
                            )}

                            {/* Status */}
                            <StatusBadge status={task.status} />

                            {/* Priority */}
                            <PriorityBadge priority={task.priority} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right side */}
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:justify-end">
                      {/* Assignee */}
                      {assignee && (
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={assignee.name}
                            colorKey={assignee.id || assignee._id || assignee.name}
                            size="sm"
                          />
                          <span className="max-w-[130px] truncate text-sm text-slate-700">
                            {assignee.name}
                          </span>
                        </div>
                      )}

                      {/* Due date */}
                      <div
                        className={`flex items-center gap-1.5 text-xs ${
                          overdue ? "font-semibold text-red-600" : "font-medium text-slate-600"
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {isTaskArchived
                            ? `Archived ${formatDate(task.archivedAt)}`
                            : formatDate(task.dueDate)}
                        </span>
                      </div>

                      {/* Edit (active tasks only, permitted users) */}
                      {!isTaskArchived && editable && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError("");
                            setEditingTask(task);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-indigo-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer"
                          title="Edit Task"
                        >
                          <Edit className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      )}

                      {/* Archive (OWNER / ADMIN only, active tasks) */}
                      {!isTaskArchived && isTeamAdminOrOwner && (
                        <button
                          type="button"
                          disabled={!lifecycleAllowed}
                          onClick={() => setTaskToArchive(task)}
                          title={
                            isTeamArchived
                              ? "Archived team is read-only"
                              : projectArchived
                                ? "Parent project is archived"
                                : "Archive Task"
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Archive className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Archive</span>
                        </button>
                      )}

                      {/* Restore (OWNER / ADMIN only, archived tasks) */}
                      {isTaskArchived && isTeamAdminOrOwner && (
                        <button
                          type="button"
                          disabled={!lifecycleAllowed}
                          onClick={() => setTaskToRestore(task)}
                          title={
                            isTeamArchived
                              ? "Cannot restore tasks in an archived team"
                              : projectArchived
                                ? "Cannot restore tasks in an archived project"
                                : "Restore Task"
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Restore</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PAGINATION */}
      {!tasksLoading && totalTasks > 0 && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            Page {safeCurrentPage} of {totalPages} ({totalTasks}{" "}
            {totalTasks === 1 ? "task" : "tasks"})
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label="Previous page"
              disabled={tasksLoading || safeCurrentPage <= 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              <span className="inline-flex items-center gap-1">
                <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>Previous</span>
              </span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label="Next page"
              disabled={tasksLoading || safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            >
              <span className="inline-flex items-center gap-1">
                <span>Next</span>
                <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
            </Button>
          </div>
        </div>
      )}
        </>
      )}

      {/* CREATE TASK MODAL */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setModalError("");
        }}
        title="Create Task"
        description={selectedTeam ? `Create a task for ${selectedTeam.name}.` : ""}
      >
        <TaskForm
          projects={availableProjects}
          members={activeTeamMembers}
          onSubmit={handleCreateTask}
          onCancel={() => {
            setIsCreateModalOpen(false);
            setModalError("");
          }}
          submitLabel={isSubmitting ? "Creating..." : "Create Task"}
          isSubmitting={isSubmitting}
          error={modalError}
        />
      </Modal>

      {/* EDIT TASK MODAL */}
      <Modal
        isOpen={Boolean(editingTask)}
        onClose={() => {
          setEditingTask(null);
          setModalError("");
        }}
        title="Edit Task"
        description="Update task details, status, priority, or assignee."
      >
        {editingTask && (
          <TaskForm
            key={`${editingTask._id || editingTask.id}-${editingTask.updatedAt || editingTask.name}`}
            initialData={editingTask}
            projects={availableProjects}
            members={activeTeamMembers}
            onSubmit={handleUpdateTask}
            onCancel={() => {
              setEditingTask(null);
              setModalError("");
            }}
            submitLabel={isSubmitting ? "Saving..." : "Save Changes"}
            isSubmitting={isSubmitting}
            error={modalError}
          />
        )}
      </Modal>

      {/* ARCHIVE CONFIRMATION */}
      <ConfirmDialog
        isOpen={Boolean(taskToArchive)}
        onClose={() => setTaskToArchive(null)}
        onConfirm={handleConfirmArchiveTask}
        title="Archive Task"
        message={`Are you sure you want to archive "${taskToArchive?.name}"? Its comments and activity history will be preserved.`}
        confirmText="Archive Task"
        isDestructive={true}
      />

      {/* RESTORE CONFIRMATION */}
      <ConfirmDialog
        isOpen={Boolean(taskToRestore)}
        onClose={() => setTaskToRestore(null)}
        onConfirm={handleConfirmRestoreTask}
        title="Restore Task"
        message={`Restore "${taskToRestore?.name}" back to the active task board?`}
        confirmText="Restore Task"
        isDestructive={false}
      />
    </div>
  );
};

export default Tasks;