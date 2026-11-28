import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import apiClient from "../api/client";

import PageLoader from "../components/ui/PageLoader";
const ITEMS_PER_PAGE = 5;


const getInitials = (name = "") => {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";
};

const getAvatarColor = (id = "") => {
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-purple-100 text-purple-700",
    "bg-green-100 text-green-700",
    "bg-orange-100 text-orange-700",
    "bg-pink-100 text-pink-700",
    "bg-cyan-100 text-cyan-700",
  ];

  const str = id ? id.toString() : "user";
  let total = 0;
  for (let i = 0; i < str.length; i++) {
    total += str.charCodeAt(i);
  }

  return colors[total % colors.length];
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
  const [currentUser, setCurrentUser] = useState(null);
  const [availableTeams, setAvailableTeams] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [tasksList, setTasksList] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");

  const [sortBy, setSortBy] = useState("dueDate");
  const [currentPage, setCurrentPage] = useState(1);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -------------------------------------------------------
  // Initial load
  // -------------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const [userRes, teamsRes, projectsRes, tasksRes] =
          await Promise.allSettled([
            apiClient.get("/auth/me"),
            apiClient.get("/teams"),
            apiClient.get("/projects"),
            apiClient.get("/tasks"),
          ]);

        if (!isMounted) return;

        if (userRes.status === "fulfilled" && userRes.value?.data?.user) {
          setCurrentUser(userRes.value.data.user);
        }

        let teams = [];
        if (teamsRes.status === "fulfilled") {
          const payload = teamsRes.value?.data?.teams ?? teamsRes.value?.data ?? [];
          teams = Array.isArray(payload) ? payload : [];
        }
        setAvailableTeams(teams);

        let projects = [];
        if (projectsRes.status === "fulfilled") {
          const payload = projectsRes.value?.data?.projects ?? projectsRes.value?.data ?? [];
          projects = Array.isArray(payload) ? payload : [];
        }
        setProjectsList(projects);

        let tasks = [];
        if (tasksRes.status === "fulfilled") {
          const payload = tasksRes.value?.data?.tasks ?? tasksRes.value?.data ?? [];
          tasks = Array.isArray(payload) ? payload : [];
        }
        setTasksList(tasks);

        if (teams.length > 0) {
          setSelectedTeamId((prev) => {
            const exists = teams.some((t) => (t._id || t.id) === prev);
            return exists ? prev : (teams[0]._id || teams[0].id);
          });
        } else {
          setSelectedTeamId(null);
        }
      } catch (err) {
        console.error("Failed to load tasks page data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // -------------------------------------------------------
  // Fetch members when team changes
  // -------------------------------------------------------

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    let isMounted = true;
    apiClient
      .get(`/teams/${selectedTeamId}/members`)
      .then((res) => {
        if (isMounted) {
          const membersPayload = res.data?.members ?? res.data ?? [];
          setTeamMembers(Array.isArray(membersPayload) ? membersPayload : []);
        }
      })
      .catch((err) => {
        console.error("Failed to load team members:", err);
        if (isMounted) setTeamMembers([]);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedTeamId]);

  const selectedTeam = useMemo(() => {
    return (
      availableTeams.find(
        (team) => (team._id || team.id) === selectedTeamId
      ) || null
    );
  }, [availableTeams, selectedTeamId]);

  // -------------------------------------------------------
  // Team projects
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
  // Current user's membership
  // -------------------------------------------------------

  const currentUserMembership = useMemo(() => {
    if (!currentUser) return null;
    const currentId = currentUser.id || currentUser._id;
    return teamMembers.find((member) => {
      const memberUserId =
        member.user?._id || member.user?.id || member.user;
      return (
        memberUserId?.toString() === currentId?.toString() &&
        member.leftAt === null
      );
    });
  }, [teamMembers, currentUser]);

  const canCreateTask = Boolean(currentUserMembership);

  // -------------------------------------------------------
  // New task state
  // -------------------------------------------------------

  const [newTask, setNewTask] = useState({
    name: "",
    description: "",
    project: "",
    assignedTo: null,
    status: "TODO",
    priority: "MEDIUM",
    dueDate: "",
  });

  // -------------------------------------------------------
  // Change selected team
  // -------------------------------------------------------

  const handleTeamChange = (teamId) => {
    setSelectedTeamId(teamId);

    const teamProjects = projectsList.filter((project) => {
      const pTeamId =
        project.team?._id || project.team?.id || project.team;
      return (
        pTeamId?.toString() === teamId?.toString() &&
        project.archivedAt === null
      );
    });

    setNewTask((prev) => ({
      ...prev,
      project: teamProjects[0]?._id || teamProjects[0]?.id || "",
      assignedTo: null,
    }));

    // Reset filters
    setSearchQuery("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setAssigneeFilter("ALL");
    setCurrentPage(1);
  };

  // -------------------------------------------------------
  // Filter + sort tasks
  // -------------------------------------------------------

  const filteredTasks = useMemo(() => {
    let result = tasksList.filter((task) => task.archivedAt === null);

    // Filter by selected team via task's project
    result = result.filter((task) => {
      const taskProjectId =
        task.project?._id || task.project?.id || task.project;

      const project = projectsList.find(
        (p) => (p._id || p.id)?.toString() === taskProjectId?.toString()
      );

      const pTeamId = project?.team?._id || project?.team?.id || project?.team;
      return pTeamId?.toString() === selectedTeamId?.toString();
    });

    // Search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();

      result = result.filter((task) => {
        const taskProjectId =
          task.project?._id || task.project?.id || task.project;
        const project = projectsList.find(
          (p) => (p._id || p.id)?.toString() === taskProjectId?.toString()
        );

        const assigneeId =
          task.assignedTo?._id || task.assignedTo?.id || task.assignedTo;
        const assignee = activeTeamMembers.find(
          (m) => m.user?.id?.toString() === assigneeId?.toString()
        );

        const taskName = task.name?.toLowerCase() || "";
        const taskDesc = task.description?.toLowerCase() || "";
        const projectName = project?.name?.toLowerCase() || "";
        const assigneeName = (task.assignedTo?.name || assignee?.user?.name || "").toLowerCase();

        return (
          taskName.includes(query) ||
          taskDesc.includes(query) ||
          projectName.includes(query) ||
          assigneeName.includes(query)
        );
      });
    }

    // Status
    if (statusFilter !== "ALL") {
      result = result.filter((task) => task.status === statusFilter);
    }

    // Priority
    if (priorityFilter !== "ALL") {
      result = result.filter((task) => task.priority === priorityFilter);
    }

    // Assignee
    if (assigneeFilter !== "ALL") {
      result = result.filter((task) => {
        const assigneeId =
          task.assignedTo?._id || task.assignedTo?.id || task.assignedTo;
        return assigneeId?.toString() === assigneeFilter?.toString();
      });
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "dueDate") {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }

      if (sortBy === "createdAt") {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }

      if (sortBy === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }

      if (sortBy === "priority") {
        const priorityOrder = {
          HIGH: 1,
          MEDIUM: 2,
          LOW: 3,
        };
        return (
          (priorityOrder[a.priority] || 99) -
          (priorityOrder[b.priority] || 99)
        );
      }

      if (sortBy === "status") {
        return (a.status || "").localeCompare(b.status || "");
      }

      return 0;
    });

    return result;
  }, [
    tasksList,
    projectsList,
    selectedTeamId,
    searchQuery,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    sortBy,
    activeTeamMembers,
  ]);

  // -------------------------------------------------------
  // Pagination
  // -------------------------------------------------------

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedTasks = filteredTasks.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  // -------------------------------------------------------
  // Create task
  // -------------------------------------------------------

  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (!canCreateTask) {
      setToastMessage("You must be an active member of this team.");
      return;
    }

    if (!newTask.name.trim()) {
      setToastMessage("Task name is required.");
      return;
    }

    if (!newTask.project) {
      setToastMessage("Please select a project.");
      return;
    }

    if (!newTask.dueDate) {
      setToastMessage("Due date is required.");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        name: newTask.name.trim(),
        description: newTask.description?.trim() || "",
        projectId: newTask.project,
        status: newTask.status,
        priority: newTask.priority,
        dueDate: newTask.dueDate,
      };

      if (newTask.assignedTo) {
        payload.assignedTo = newTask.assignedTo;
      }

      const res = await apiClient.post("/tasks", payload);
      const created = res.data?.task || res.data;

      // Refresh task list from backend
      const tasksRes = await apiClient.get("/tasks");
      const fetchedTasks = tasksRes.data?.tasks ?? tasksRes.data ?? [];
      setTasksList(Array.isArray(fetchedTasks) ? fetchedTasks : [created, ...tasksList]);

      setIsCreateModalOpen(false);

      setCurrentPage(1);
      setToastMessage("Task created successfully.");
    } catch (err) {
      setToastMessage(err.message || "Failed to create task.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------
  // Archive task
  // -------------------------------------------------------

  const handleArchiveTask = async (taskId) => {
    try {
      await apiClient.delete(`/tasks/${taskId}`);

      setTasksList((prev) =>
        prev.map((task) =>
          (task._id || task.id) === taskId
            ? { ...task, archivedAt: new Date().toISOString() }
            : task
        )
      );

      setToastMessage("Task archived.");
    } catch (err) {
      setToastMessage(err.message || "Failed to archive task.");
    }
  };

  // -------------------------------------------------------
  // Open create modal
  // -------------------------------------------------------

  const openCreateModal = () => {
    if (!canCreateTask) {
      setToastMessage("You must be an active team member to create tasks.");
      return;
    }

    setNewTask({
      name: "",
      description: "",
      project: availableProjects[0]?._id || availableProjects[0]?.id || "",
      assignedTo: activeTeamMembers[0]?.user?.id || null,
      status: "TODO",
      priority: "MEDIUM",
      dueDate: "",
    });

    setIsCreateModalOpen(true);
  };

  if (loading) {
    return (
      <PageLoader message="Loading tasks..." />
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage tasks across your team projects.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={!canCreateTask}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition cursor-pointer ${
            canCreateTask
              ? "bg-blue-600 hover:bg-blue-700"
              : "cursor-not-allowed bg-gray-400"
          }`}
        >
          <Plus size={18} />
          Create Task
        </button>
      </div>

      {/* TEAM SELECTOR */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Users size={20} />
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Current team
              </p>
              <p className="font-semibold text-gray-900">
                {selectedTeam?.name || "No team selected"}
              </p>
            </div>
          </div>

          <select
            value={selectedTeamId || ""}
            onChange={(e) => handleTeamChange(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {availableTeams.length === 0 ? (
              <option value="">No teams available</option>
            ) : (
              availableTeams.map((team) => {
                const tId = team._id || team.id;
                return (
                  <option key={tId} value={tId}>
                    {team.name}
                  </option>
                );
              })
            )}
          </select>
        </div>

        {!canCreateTask && selectedTeamId && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            You are not an active member of this team.
          </p>
        )}
      </div>

      {/* FILTERS */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search tasks..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Status */}
          <div className="relative">
            <Filter
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full appearance-none rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All statuses</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {/* Priority */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>

          {/* Assignee */}
          <select
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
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
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
          <span>Sort by</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded border border-gray-200 bg-transparent px-2 py-1 text-xs text-gray-700 outline-none"
          >
            <option value="dueDate">Due Date</option>
            <option value="createdAt">Date Created</option>
            <option value="name">Name</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {/* TASK SUMMARY */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckSquare size={20} className="text-blue-600" />
          <h2 className="font-semibold text-gray-900">
            {selectedTeam?.name || "Team"} tasks
          </h2>
        </div>

        <p className="text-sm text-gray-500">
          {filteredTasks.length} {filteredTasks.length === 1 ? "task" : "tasks"}
        </p>
      </div>

      {/* TASK LIST */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {paginatedTasks.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CheckCircle2 size={42} className="mx-auto text-gray-300" />
            <h3 className="mt-4 font-semibold text-gray-900">No tasks found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or create a new task.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {paginatedTasks.map((task) => {
              const taskId = task._id || task.id;

              const taskProjectId =
                task.project?._id || task.project?.id || task.project;
              const project =
                typeof task.project === "object" && task.project !== null && task.project.name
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

              const overdue = isOverdue(task.dueDate, task.status);

              return (
                <div key={taskId} className="p-5 transition hover:bg-gray-50">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Task information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-1 h-3 w-3 shrink-0 rounded-full ${
                            task.status === "COMPLETED"
                              ? "bg-green-500"
                              : task.status === "IN_PROGRESS"
                              ? "bg-blue-500"
                              : "bg-gray-300"
                          }`}
                        />

                        <div className="min-w-0">
                          <Link
                            to={`/tasks/${taskId}`}
                            state={{ task }}
                            className="font-semibold text-gray-900 hover:text-blue-600"
                          >
                            {task.name}
                          </Link>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {/* Project */}
                            {project && (
                              <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
                                {project.name}
                              </span>
                            )}

                            {/* Status */}
                            <span
                              className={`rounded-md px-2 py-1 text-xs font-medium ${
                                task.status === "COMPLETED"
                                  ? "bg-green-100 text-green-700"
                                  : task.status === "IN_PROGRESS"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {task.status === "IN_PROGRESS"
                                ? "In progress"
                                : task.status === "COMPLETED"
                                ? "Completed"
                                : "To do"}
                            </span>

                            {/* Priority */}
                            <span
                              className={`rounded-md px-2 py-1 text-xs font-medium ${
                                task.priority === "HIGH"
                                  ? "bg-red-100 text-red-700"
                                  : task.priority === "MEDIUM"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-green-100 text-green-700"
                              }`}
                            >
                              {task.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right side */}
                    <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                      {/* Assignee */}
                      {assignee && (
                        <div className="flex items-center gap-2">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${getAvatarColor(
                              assignee.id || assignee._id
                            )}`}
                          >
                            {getInitials(assignee.name)}
                          </div>
                          <span className="max-w-[130px] truncate text-sm text-gray-600">
                            {assignee.name}
                          </span>
                        </div>
                      )}

                      {/* Due date */}
                      <div
                        className={`flex items-center gap-2 text-sm ${
                          overdue ? "font-medium text-red-600" : "text-gray-500"
                        }`}
                      >
                        <Calendar size={16} />
                        {formatDate(task.dueDate)}
                      </div>

                      {/* Archive */}
                      <button
                        type="button"
                        onClick={() => handleArchiveTask(taskId)}
                        className="text-sm font-medium text-gray-400 transition hover:text-red-600 cursor-pointer"
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PAGINATION */}
      {filteredTasks.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Page {safeCurrentPage} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              className="rounded-lg border border-gray-300 p-2 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              className="rounded-lg border border-gray-300 p-2 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            {/* Modal header */}
            <div className="border-b border-gray-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-gray-900">Create task</h2>
              <p className="mt-1 text-sm text-gray-500">
                Create a task for{" "}
                <span className="font-medium text-gray-700">
                  {selectedTeam?.name}
                </span>
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateTask} className="space-y-5 p-6">
              {/* Task name */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Task name
                </label>
                <input
                  type="text"
                  value={newTask.name}
                  onChange={(e) =>
                    setNewTask((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Build login page"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Describe the task..."
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Project */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Project
                </label>
                <select
                  value={newTask.project}
                  onChange={(e) =>
                    setNewTask((prev) => ({ ...prev, project: e.target.value }))
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select a project</option>
                  {availableProjects.map((project) => {
                    const pId = project._id || project.id;
                    return (
                      <option key={pId} value={pId}>
                        {project.name}
                      </option>
                    );
                  })}
                </select>

                {availableProjects.length === 0 && (
                  <p className="mt-1 text-xs text-red-500">
                    This team has no active projects. Create a project first.
                  </p>
                )}
              </div>

              {/* Assignee */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Assign to
                </label>
                <select
                  value={newTask.assignedTo || ""}
                  onChange={(e) =>
                    setNewTask((prev) => ({
                      ...prev,
                      assignedTo: e.target.value || null,
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Unassigned</option>
                  {activeTeamMembers.map((member) => (
                    <option key={member.user.id} value={member.user.id}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status + Priority */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    value={newTask.status}
                    onChange={(e) =>
                      setNewTask((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="TODO">To do</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(e) =>
                      setNewTask((prev) => ({
                        ...prev,
                        priority: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              {/* Due date */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Due date
                </label>
                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) =>
                    setNewTask((prev) => ({
                      ...prev,
                      dueDate: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !canCreateTask ||
                    availableProjects.length === 0
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 cursor-pointer"
                >
                  {isSubmitting ? "Creating..." : "Create task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[60] rounded-lg bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <div className="flex items-center gap-3">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage("")}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;