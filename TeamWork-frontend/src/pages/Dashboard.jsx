import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  PlayCircle,
  CheckSquare,
  CheckCircle2,
  Clock,
  UserCheck,
  ArrowRight,
  Plus,
  Calendar,
  Users,
} from "lucide-react";

import StatusBadge from "../components/ui/StatusBadge";
import PriorityBadge from "../components/ui/PriorityBadge";
import Avatar from "../components/ui/Avatar";
import apiClient from "../api/client";
import PageLoader from "../components/ui/PageLoader";

const getInitials = (name = "") => {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const getAvatarColor = (id = "") => {
  const colors = [
    "bg-indigo-600",
    "bg-purple-600",
    "bg-emerald-600",
    "bg-amber-600",
    "bg-rose-600",
  ];

  const index =
    id
      .toString()
      .split("")
      .reduce((total, char) => total + char.charCodeAt(0), 0) %
    colors.length;

  return colors[index];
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

const Dashboard = () => {
  const [taskFilter, setTaskFilter] = useState("ALL");
  const [errorMessage, setErrorMessage] = useState("");
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getDashboard = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const response = await apiClient.get("/dashboard");

        const data = response.data?.data ?? response.data;

        setDashboardData(data);
      } catch (error) {
        setErrorMessage(
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch dashboard data"
        );
      } finally {
        setLoading(false);
      }
    };

    getDashboard();
  }, []);

  const summary = dashboardData?.summary;

  const projects = dashboardData?.projects ?? [];
  const tasks = dashboardData?.tasks ?? [];
  const activities = dashboardData?.activities ?? [];
  const teams = dashboardData?.teams ?? [];

  /*
   * A user is considered new when they have not created or joined
   * any teams, projects, or tasks yet.
   */
  const isNewUser =
    teams.length === 0 &&
    projects.length === 0 &&
    tasks.length === 0;

  const completionRate =
    summary?.tasks?.total > 0
      ? Math.round(
        (summary.tasks.completed / summary.tasks.total) * 100
      )
      : 0;

  const statCards = [
    {
      title: "Total Projects",
      value: summary?.projects?.total ?? 0,
      subtitle: "Across your teams",
      icon: FolderKanban,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      title: "Active Projects",
      value: summary?.projects?.active ?? 0,
      subtitle: "Currently in progress",
      icon: PlayCircle,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "Total Tasks",
      value: summary?.tasks?.total ?? 0,
      subtitle: "Active work items",
      icon: CheckSquare,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Completed Tasks",
      value: summary?.tasks?.completed ?? 0,
      subtitle: `${completionRate}% completion rate`,
      icon: CheckCircle2,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      title: "Overdue Tasks",
      value: summary?.tasks?.overdue ?? 0,
      subtitle: "Needs attention",
      icon: Clock,
      color: "text-rose-600",
      bg: "bg-rose-50",
    },
    {
      title: "My Tasks",
      value: summary?.myTasks ?? 0,
      subtitle: "Assigned to you",
      icon: UserCheck,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  const filteredTasks =
    taskFilter === "ALL"
      ? tasks.slice(0, 5)
      : tasks
        .filter((task) => task.status === taskFilter)
        .slice(0, 5);

  if (loading) {
    return (
      <PageLoader message="Loading dashboard ..." />
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Error */}
      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </div>
      )}

      {/* =========================================================
          NEW USER DASHBOARD
          ========================================================= */}
      {isNewUser ? (
        <div className="space-y-6">
          {/* Welcome Hero */}
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6 sm:p-8 lg:p-10">
            <div className="max-w-3xl">
              <div className="inline-flex items-center rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                Welcome to TeamFlow
              </div>

              <h1 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-gray-900">
                Let’s get your workspace set up.
              </h1>

              <p className="mt-3 max-w-2xl text-sm sm:text-base leading-6 text-gray-600">
                TeamFlow helps you organize teams, projects, and
                tasks in one place. Start by creating your first team,
                then create a project and add tasks to get your work
                moving.
              </p>

              <div className="mt-6">
                <Link
                  to="/team"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition"
                >
                  <Users className="h-4 w-4" />
                  Create your first team
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Getting Started */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">
                Getting started
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Follow these three steps to start using TeamFlow.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100">
              {/* Step 1 */}
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                    <Users className="h-5 w-5 text-indigo-600" />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Step 01
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  Create a team
                </h3>

                <p className="mt-2 text-sm leading-5 text-gray-500">
                  Bring your teammates together and give everyone a
                  place to collaborate.
                </p>

                <Link
                  to="/team"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                >
                  Create team
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Step 2 */}
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50">
                    <FolderKanban className="h-5 w-5 text-purple-600" />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
                    Step 02
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  Create a project
                </h3>

                <p className="mt-2 text-sm leading-5 text-gray-500">
                  Organize your work around a project with clear
                  goals, deadlines, and progress.
                </p>

                <Link
                  to="/projects"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-purple-500"
                >
                  Explore projects
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Step 3 */}
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                    <CheckSquare className="h-5 w-5 text-emerald-600" />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                    Step 03
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  Add tasks
                </h3>

                <p className="mt-2 text-sm leading-5 text-gray-500">
                  Break your project into tasks, assign work, and
                  track progress from start to completion.
                </p>

                <Link
                  to="/tasks"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:text-emerald-500"
                >
                  Explore tasks
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Empty Workspace Message */}
          <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/60 p-6 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white border border-gray-200">
              <FolderKanban className="h-4.5 w-4.5 text-gray-400" />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-gray-900">
              Your workspace is ready
            </h3>

            <p className="mt-1 mx-auto max-w-md text-xs leading-5 text-gray-500">
              Once you create your first team, your projects,
              tasks, activity, and progress will appear here.
            </p>
          </div>
        </div>
      ) : (
        /* =========================================================
           NORMAL DASHBOARD
           ========================================================= */
        <div className="space-y-8">
          {/* Welcome Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                TeamFlow Dashboard
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Overview of your projects, tasks, teams, and recent
                activity.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 transition"
              >
                <FolderKanban className="w-3.5 h-3.5 text-gray-500" />
                <span>All Projects</span>
              </Link>

              <Link
                to="/tasks"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Task</span>
              </Link>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs transition hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      {card.title}
                    </p>

                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.bg}`}
                    >
                      <Icon
                        className={`h-4.5 w-4.5 ${card.color}`}
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="text-3xl font-extrabold text-gray-900">
                      {card.value}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Project Overview */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Project Overview
                    </h2>

                    <p className="text-xs text-gray-500 mt-0.5">
                      Latest projects and their task progress
                    </p>
                  </div>

                  <Link
                    to="/projects"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 inline-flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="divide-y divide-gray-100">
                  {projects.length === 0 ? (
                    <div className="p-6 text-center text-sm text-gray-500">
                      No active projects yet.
                    </div>
                  ) : (
                    projects.slice(0, 5).map((project) => {
                      const owner = project.owner;
                      const progress = project.progress ?? 0;

                      return (
                        <div
                          key={project._id || project.id}
                          className="p-5 hover:bg-gray-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <Link
                                to={`/projects/${project._id || project.id
                                  }`}
                                className="text-sm font-semibold text-gray-900 hover:text-indigo-600 transition truncate"
                              >
                                {project.name}
                              </Link>

                              <StatusBadge status={project.status} />
                            </div>

                            <p className="text-xs text-gray-500 line-clamp-1">
                              {project.description ||
                                "No description"}
                            </p>

                            <div className="flex items-center gap-4 text-xs text-gray-400 pt-1">
                              {owner && (
                                <div className="flex items-center gap-1.5 text-gray-600">
                                  <Avatar
                                    name={owner.name}
                                    initials={getInitials(owner.name)}
                                    badgeColor={getAvatarColor(
                                      owner._id || owner.id
                                    )}
                                    size="xs"
                                  />

                                  <span className="text-[11px] font-medium">
                                    {owner.name}
                                  </span>
                                </div>
                              )}

                              <div className="flex items-center gap-1 text-[11px]">
                                <Calendar className="w-3 h-3 text-gray-400" />

                                <span>
                                  Due {formatDate(project.dueDate)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="sm:w-44 shrink-0 space-y-1.5">
                            <div className="flex justify-between text-xs font-medium text-gray-600">
                              <span>Progress</span>

                              <span className="font-semibold text-gray-900">
                                {progress}%
                              </span>
                            </div>

                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-2 rounded-full transition-all duration-500 ${progress === 100
                                    ? "bg-emerald-500"
                                    : progress > 50
                                      ? "bg-indigo-600"
                                      : "bg-amber-500"
                                  }`}
                                style={{
                                  width: `${progress}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Task Overview */}
              <div className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Task Backlog
                    </h2>

                    <p className="text-xs text-gray-500 mt-0.5">
                      Latest work items across your teams
                    </p>
                  </div>

                  {/* Status tabs */}
                  <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl text-xs font-medium">
                    {[
                      "ALL",
                      "TODO",
                      "IN_PROGRESS",
                      "COMPLETED",
                    ].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setTaskFilter(status)}
                        className={`px-2.5 py-1 rounded-lg transition capitalize cursor-pointer ${taskFilter === status
                            ? "bg-white text-gray-900 font-semibold shadow-xs"
                            : "text-gray-500 hover:text-gray-800"
                          }`}
                      >
                        {status === "ALL"
                          ? "All"
                          : status
                            .replace("_", " ")
                            .toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {filteredTasks.length === 0 ? (
                    <div className="p-6 text-center text-sm text-gray-500">
                      No tasks found.
                    </div>
                  ) : (
                    filteredTasks.map((task) => {
                      const assignee = task.assignedTo;
                      const project = task.project;

                      return (
                        <div
                          key={task._id || task.id}
                          className="p-4 sm:px-5 hover:bg-gray-50/70 transition flex items-center justify-between gap-4"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link
                                to={`/tasks/${task._id || task.id
                                  }`}
                                className="text-sm font-medium text-gray-900 hover:text-indigo-600 transition truncate"
                              >
                                {task.name}
                              </Link>

                              <PriorityBadge
                                priority={task.priority}
                              />
                            </div>

                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              {project && (
                                <span className="text-gray-500 font-medium truncate max-w-[160px]">
                                  {project.name}
                                </span>
                              )}

                              {project && <span>&bull;</span>}

                              <span>
                                Due {formatDate(task.dueDate)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <StatusBadge status={task.status} />

                            {assignee && (
                              <Avatar
                                name={assignee.name}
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
                    })
                  )}
                </div>

                <div className="p-3.5 bg-gray-50/60 border-t border-gray-100 text-center">
                  <Link
                    to="/tasks"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 inline-flex items-center gap-1"
                  >
                    <span>Explore all tasks</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Recent Activity */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <h2 className="text-base font-bold text-gray-900">
                    Recent Activity
                  </h2>

                  <Link
                    to="/activity"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    Full Log &rarr;
                  </Link>
                </div>

                <div className="mt-5 relative">
                  <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-100" />

                  <div className="space-y-6">
                    {activities.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No recent activity.
                      </p>
                    ) : (
                      activities.slice(0, 5).map((activity) => {
                        const actor = activity.actor;

                        if (!actor) return null;

                        return (
                          <div
                            key={activity._id || activity.id}
                            className="relative flex items-start gap-3 pl-1"
                          >
                            <div className="relative z-10">
                              <Avatar
                                name={actor.name}
                                initials={getInitials(actor.name)}
                                badgeColor={getAvatarColor(
                                  actor._id || actor.id
                                )}
                                size="xs"
                              />
                            </div>

                            <div className="flex-1 min-w-0 pt-0.5">
                              <p className="text-xs text-gray-800 leading-relaxed">
                                <span className="font-semibold text-gray-900">
                                  {actor.name}
                                </span>{" "}
                                {activity.description}
                              </p>

                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {formatDate(activity.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Teams Overview */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      Your Teams
                    </h2>

                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Teams you currently belong to
                    </p>
                  </div>

                  <Link
                    to="/team"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                  >
                    Manage
                  </Link>
                </div>

                <div className="mt-4 space-y-3">
                  {teams.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      You are not part of any active teams.
                    </p>
                  ) : (
                    teams.slice(0, 5).map((team) => (
                      <div
                        key={team._id || team.id}
                        className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                            <Users className="h-4 w-4 text-indigo-600" />
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-900 truncate">
                              {team.name}
                            </p>

                            <p className="text-[11px] text-gray-500">
                              {team.memberCount ?? 0}{" "}
                              {team.memberCount === 1
                                ? "member"
                                : "members"}
                            </p>
                          </div>
                        </div>

                        <span className="text-[10px] font-semibold uppercase text-gray-400">
                          {team.role}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;