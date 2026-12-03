const Project = require("../projects/project.model");
const Task = require("../tasks/tasks.model");
const Team = require("../teams/team.model");
const TeamMember = require("../teams/teamMember.model");
const Activity = require("../activities/activity.model");

const TASK_DISPLAY_SELECT = "_id name status priority dueDate project assignedTo createdAt";
const PROJECT_DISPLAY_SELECT = "_id name description status dueDate owner createdAt";

const buildEmptyDashboardResponse = () => ({
  summary: {
    projects: {
      total: 0,
      planning: 0,
      active: 0,
      completed: 0,
    },
    tasks: {
      total: 0,
      todo: 0,
      inProgress: 0,
      completed: 0,
      low: 0,
      medium: 0,
      high: 0,
      overdue: 0,
    },
    myTasks: 0,
  },
  projects: [],
  tasks: [],
  tasksByStatus: {
    TODO: [],
    IN_PROGRESS: [],
    COMPLETED: [],
  },
  activities: [],
  teams: [],
});

const isTaskOverdue = (task, now) => {
  if (!task?.dueDate || task.status === "COMPLETED") {
    return false;
  }

  const parsedDueDate = new Date(task.dueDate);
  if (Number.isNaN(parsedDueDate.getTime())) {
    return false;
  }

  return parsedDueDate < now;
};

const fetchRecentTasks = (filter) =>
  Task.find(filter)
    .select(TASK_DISPLAY_SELECT)
    .sort({ createdAt: -1, _id: -1 })
    .limit(5)
    .populate("assignedTo", "name email")
    .populate("project", "name")
    .lean();

const getDashboardData = async (userId) => {
  const memberships = await TeamMember.find({
    user: userId,
    leftAt: null,
  })
    .select("team role")
    .lean();

  if (memberships.length === 0) {
    return buildEmptyDashboardResponse();
  }

  const memberTeamIds = memberships.map((member) => member.team);

  // Exclude archived teams from all active Dashboard metrics and collections.
  const teams = await Team.find({
    _id: { $in: memberTeamIds },
    archivedAt: null,
  }).lean();

  if (teams.length === 0) {
    return buildEmptyDashboardResponse();
  }

  const activeTeamIds = teams.map((team) => team._id);

  const [allProjects, recentProjects, activities, memberCountRows] = await Promise.all([
    Project.find({
      team: { $in: activeTeamIds },
      archivedAt: null,
    })
      .select("_id status")
      .lean(),
    Project.find({
      team: { $in: activeTeamIds },
      archivedAt: null,
    })
      .select(PROJECT_DISPLAY_SELECT)
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .populate("owner", "name email")
      .lean(),
    Activity.find({
      team: { $in: activeTeamIds },
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .populate("actor", "name email")
      .lean(),
    TeamMember.aggregate([
      {
        $match: {
          team: { $in: activeTeamIds },
          leftAt: null,
        },
      },
      {
        $group: {
          _id: "$team",
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  let planningProjects = 0;
  let activeProjects = 0;
  let completedProjects = 0;
  const projectIds = [];

  for (const project of allProjects) {
    projectIds.push(project._id);
    if (project.status === "PLANNING") planningProjects += 1;
    else if (project.status === "ACTIVE") activeProjects += 1;
    else if (project.status === "COMPLETED") completedProjects += 1;
  }

  let taskStats = [];
  let tasks = [];
  let todoTaskList = [];
  let inProgressTaskList = [];
  let completedTaskList = [];

  if (projectIds.length > 0) {
    const baseTaskFilter = {
      project: { $in: projectIds },
      archivedAt: null,
    };

    [taskStats, tasks, todoTaskList, inProgressTaskList, completedTaskList] =
      await Promise.all([
        Task.find(baseTaskFilter)
          .select("project status priority dueDate assignedTo")
          .lean(),
        fetchRecentTasks(baseTaskFilter),
        fetchRecentTasks({ ...baseTaskFilter, status: "TODO" }),
        fetchRecentTasks({ ...baseTaskFilter, status: "IN_PROGRESS" }),
        fetchRecentTasks({ ...baseTaskFilter, status: "COMPLETED" }),
      ]);
  }

  const now = new Date();
  const userIdStr = userId.toString();
  const recentProjectIdSet = new Set(recentProjects.map((project) => project._id.toString()));
  const projectProgressMap = new Map();

  let todoTasks = 0;
  let inProgressTasks = 0;
  let completedTasks = 0;
  let lowTasks = 0;
  let mediumTasks = 0;
  let highTasks = 0;
  let overdueTasks = 0;
  let myTasks = 0;

  for (const task of taskStats) {
    if (task.status === "TODO") todoTasks += 1;
    else if (task.status === "IN_PROGRESS") inProgressTasks += 1;
    else if (task.status === "COMPLETED") completedTasks += 1;

    if (task.priority === "LOW") lowTasks += 1;
    else if (task.priority === "MEDIUM") mediumTasks += 1;
    else if (task.priority === "HIGH") highTasks += 1;

    if (isTaskOverdue(task, now)) {
      overdueTasks += 1;
    }

    if (task.assignedTo?.toString() === userIdStr) {
      myTasks += 1;
    }

    const projectIdStr = task.project?.toString();
    if (projectIdStr && recentProjectIdSet.has(projectIdStr)) {
      const counts = projectProgressMap.get(projectIdStr) || { total: 0, completed: 0 };
      counts.total += 1;
      if (task.status === "COMPLETED") {
        counts.completed += 1;
      }
      projectProgressMap.set(projectIdStr, counts);
    }
  }

  const projectsWithProgress = recentProjects.map((project) => {
    const counts = projectProgressMap.get(project._id.toString());
    const progress =
      counts && counts.total > 0
        ? Math.round((counts.completed / counts.total) * 100)
        : 0;

    return {
      ...project,
      progress,
    };
  });

  const memberCountByTeam = new Map(
    memberCountRows.map((row) => [row._id.toString(), row.count])
  );
  const roleByTeam = new Map(
    memberships.map((member) => [member.team.toString(), member.role])
  );

  const teamsWithMemberCount = teams.map((team) => {
    const teamIdStr = team._id.toString();
    return {
      ...team,
      role: roleByTeam.get(teamIdStr),
      memberCount: memberCountByTeam.get(teamIdStr) ?? 0,
    };
  });

  return {
    summary: {
      projects: {
        total: allProjects.length,
        planning: planningProjects,
        active: activeProjects,
        completed: completedProjects,
      },

      tasks: {
        total: taskStats.length,
        todo: todoTasks,
        inProgress: inProgressTasks,
        completed: completedTasks,
        low: lowTasks,
        medium: mediumTasks,
        high: highTasks,
        overdue: overdueTasks,
      },

      myTasks,
    },

    projects: projectsWithProgress,

    tasks,

    tasksByStatus: {
      TODO: todoTaskList,
      IN_PROGRESS: inProgressTaskList,
      COMPLETED: completedTaskList,
    },

    activities,

    teams: teamsWithMemberCount,
  };
};

module.exports = {
  getDashboardData,
};