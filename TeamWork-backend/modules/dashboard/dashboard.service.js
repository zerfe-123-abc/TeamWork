const ApiError = require("../../utils/ApiError");

const Project = require("../projects/project.model");
const Task = require("../tasks/tasks.model");
const Team = require("../teams/team.model");
const TeamMember = require("../teams/teamMember.model");
const Activity = require("../activities/activity.model");

const getDashboardData = async (userId) => {
  const memberships = await TeamMember.find({
    user: userId,
    leftAt: null,
  });

  if (memberships.length === 0) {
    return;
  }

  const teamIds = memberships.map((member) => member.team);

  // 2. Get active projects from all user's teams
  const projects = await Project.find({
    team: { $in: teamIds },
    archivedAt: null,
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("owner", "name email")
    .lean();

  // We need all project IDs to calculate task statistics
  const allProjects = await Project.find({
    team: { $in: teamIds },
    archivedAt: null,
  }).select("_id");

  const projectIds = allProjects.map((project) => project._id);

  // 3. Get tasks belonging to those projects
  const tasks = await Task.find({
    project: { $in: projectIds },
    archivedAt: null,
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("assignedTo", "name email")
    .populate("project", "name")
    .lean();

  // We also need ALL tasks for accurate statistics
  const allTasks = await Task.find({
    project: { $in: projectIds },
    archivedAt: null,
  }).lean();

  // 4. Get recent activity from all user's teams
  const activities = await Activity.find({
    team: { $in: teamIds },
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("actor", "name email")
    .lean();

  // 5. Get the user's teams
  const teams = await Team.find({
    _id: { $in: teamIds },
    archivedAt: null,
  }).lean();

  // 6. Calculate project statistics
  const totalProjects = allProjects.length;

  const planningProjects = allProjects.filter(
    (project) => project.status === "PLANNING"
  ).length;

  const activeProjects = allProjects.filter(
    (project) => project.status === "ACTIVE"
  ).length;

  const completedProjects = allProjects.filter(
    (project) => project.status === "COMPLETED"
  ).length;

  // 7. Calculate task statistics
  const totalTasks = allTasks.length;

  const todoTasks = allTasks.filter(
    (task) => task.status === "TODO"
  ).length;

  const inProgressTasks = allTasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;

  const completedTasks = allTasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  const lowTasks = allTasks.filter(
    (task) => task.priority === "LOW"
  ).length;

  const mediumTasks = allTasks.filter(
    (task) => task.priority === "MEDIUM"
  ).length;

  const highTasks = allTasks.filter(
    (task) => task.priority === "HIGH"
  ).length;

  const now = new Date();

  const overdueTasks = allTasks.filter(
    (task) =>
      task.dueDate < now &&
      task.status !== "COMPLETED"
  ).length;

  const myTasks = allTasks.filter(
    (task) =>
      task.assignedTo?.toString() === userId.toString()
  ).length;

  // 8. Add project progress to dashboard projects
  const projectsWithProgress = projects.map((project) => {
    const projectTasks = allTasks.filter(
      (task) => task.project.toString() === project._id.toString()
    );

    const completedProjectTasks = projectTasks.filter(
      (task) => task.status === "COMPLETED"
    ).length;

    const progress =
      projectTasks.length > 0
        ? Math.round(
          (completedProjectTasks / projectTasks.length) * 100
        )
        : 0;

    return {
      ...project,
      progress,
    };
  });

  // 9. Add member count to each team
  const teamsWithMemberCount = await Promise.all(
    teams.map(async (team) => {
      const memberCount = await TeamMember.countDocuments({
        team: team._id,
        leftAt: null,
      });

      const membership = memberships.find(
        (member) =>
          member.team.toString() === team._id.toString()
      );

      return {
        ...team,
        role: membership?.role,
        memberCount,
      };
    })
  );

  // 10. Dashboard response
  return {
    summary: {
      projects: {
        total: totalProjects,
        planning: planningProjects,
        active: activeProjects,
        completed: completedProjects,
      },

      tasks: {
        total: totalTasks,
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

    activities,

    teams: teamsWithMemberCount,
  };
};

module.exports = {
  getDashboardData,
};