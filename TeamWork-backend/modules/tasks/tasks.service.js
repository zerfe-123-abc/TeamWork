const mongoose = require("mongoose");
const Team = require("../teams/team.model");
const Project = require("../projects/project.model");
const ApiError = require("../../utils/ApiError");
const TeamMember = require("../teams/teamMember.model");
const { ensureTeamNotArchived } = require("../teams/teams.service");
const { assertProjectNotArchived } = require("../projects/project.guards");
const { escapeRegex } = require("../../utils/validationHelpers");
const Task = require("./tasks.model");
const notificationService = require("../notifications/notification.service");
const activityService = require("../activities/activity.service");

const TASK_POPULATE_FIELDS = [
    { path: "project", select: "name team archivedAt" },
    { path: "assignedTo", select: "name email" },
    { path: "createdBy", select: "name email" }
];

const valuesAreEqual = (oldValue, newValue) => {
    if (oldValue == null && newValue == null) return true;
    if (oldValue == null || newValue == null) return false;

    if (oldValue instanceof Date || newValue instanceof Date) {
        return new Date(oldValue).toISOString() === new Date(newValue).toISOString();
    }

    return oldValue.toString() === newValue.toString();
};

const extractRefId = (ref) => {
    if (!ref) return null;
    if (typeof ref === "object" && ref._id !== undefined) {
        return ref._id ? ref._id.toString() : null;
    }
    return ref.toString();
};

const ensureActiveAssignee = async (assigneeId, teamId) => {
    if (assigneeId === undefined || assigneeId === null) {
        return;
    }

    const activeAssignee = await TeamMember.findOne({
        user: assigneeId,
        team: teamId,
        leftAt: null
    });

    if (!activeAssignee) {
        throw new ApiError(400, "Assignee must be an active member of this team");
    }
};

const resolveAdminTaskContext = async (
    userId,
    taskId,
    { teamArchivedMessage, projectArchivedMessage }
) => {
    const taskDoc = await Task.findById(taskId);
    if (!taskDoc) {
        throw new ApiError(404, "Task not found");
    }

    const projectDoc = await Project.findById(taskDoc.project);
    if (!projectDoc) {
        throw new ApiError(404, "Project not found");
    }

    const allowedMember = await TeamMember.findOne({
        user: userId,
        team: projectDoc.team,
        leftAt: null,
        role: { $in: ["ADMIN", "OWNER"] }
    });

    if (!allowedMember) {
        throw new ApiError(403, "Not allowed");
    }

    await ensureTeamNotArchived(projectDoc.team, teamArchivedMessage);
    assertProjectNotArchived(projectDoc, projectArchivedMessage);

    return { taskDoc, projectDoc };
};

const createTask = async (userId, taskData) => {
    if (!mongoose.isValidObjectId(taskData.projectId)) {
        throw new ApiError(400, "Invalid projectId");
    }

    const projectDoc = await Project.findById(taskData.projectId);
    if (!projectDoc) {
        throw new ApiError(404, "Not found");
    }

    const teamMember = await TeamMember.findOne({
        user: userId,
        team: projectDoc.team,
        leftAt: null
    });
    if (!teamMember) {
        throw new ApiError(403, "Not allowed");
    }

    await ensureTeamNotArchived(projectDoc.team, "Cannot create tasks in an archived team");
    assertProjectNotArchived(projectDoc, "Cannot create tasks in an archived project");

    await ensureActiveAssignee(taskData.assignedTo, projectDoc.team);

    const createPayload = {
        name: taskData.name,
        project: taskData.projectId,
        createdBy: userId,
        assignedTo: taskData.assignedTo ?? null,
        dueDate: taskData.dueDate
    };

    if (taskData.description !== undefined) createPayload.description = taskData.description;
    if (taskData.status !== undefined) createPayload.status = taskData.status;
    if (taskData.priority !== undefined) createPayload.priority = taskData.priority;

    const session = await mongoose.startSession();
    let task;

    try {
        await session.withTransaction(async () => {
            const liveMember = await TeamMember.findOne({ user: userId, team: projectDoc.team, leftAt: null }).session(session);
            if (!liveMember) {
                throw new ApiError(403, "Not allowed");
            }
            const liveProject = await Project.findById(projectDoc._id).session(session);
            if (!liveProject) {
                throw new ApiError(404, "Not found");
            }
            const liveTeam = await Team.findById(projectDoc.team).session(session);
            if (!liveTeam) {
                throw new ApiError(404, "The team doesn't exist");
            }
            if (liveTeam.archivedAt !== null) {
                throw new ApiError(409, "Cannot create tasks in an archived team");
            }
            assertProjectNotArchived(liveProject, "Cannot create tasks in an archived project");

            const createdTasks = await Task.create([createPayload], { session });
            task = createdTasks[0];

            await activityService.createActivity(
                {
                    actor: userId,
                    action: "TASK_CREATED",
                    entityType: "Task",
                    entityId: task._id,
                    team: projectDoc.team
                },
                session
            );

            const assigneeId = extractRefId(task.assignedTo);
            if (assigneeId) {
                await activityService.createActivity(
                    {
                        actor: userId,
                        action: "TASK_ASSIGNED",
                        entityType: "Task",
                        entityId: task._id,
                        team: projectDoc.team,
                        metadata: {
                            assignedTo: assigneeId
                        }
                    },
                    session
                );
            }
        });
    } finally {
        await session.endSession();
    }

    await task.populate(TASK_POPULATE_FIELDS);

    const assigneeId = extractRefId(task.assignedTo);
    if (assigneeId && assigneeId !== userId.toString()) {
        try {
            await notificationService.createNotification({
                recipient: assigneeId,
                type: "TASK_ASSIGNED",
                message: `You were assigned to the task "${task.name}"`,
                relatedId: task._id
            });
        } catch (error) {
            console.error("Failed to create task assignment notification:", {
                taskId: task._id?.toString(),
                recipientId: assigneeId,
                error: error.message
            });
        }
    }

    return task;
};

const getAllTasks = async (userId, query = {}) => {
    const filter = {};
    const sort = {};
    let projectIds = [];

    const {
        projectId,
        teamId,
        status,
        priority,
        assignedTo,
        search,
        sortBy,
        order,
        archived,
        page = 1,
        limit
    } = query;

    const showArchived = typeof archived === "string" && archived.trim() === "true";
    const archivedFilter = showArchived ? { archivedAt: { $ne: null } } : { archivedAt: null };

    const trimmedTeamId = typeof teamId === "string" ? teamId.trim() : undefined;
    const trimmedProjectId = typeof projectId === "string" ? projectId.trim() : undefined;
    const trimmedAssignedTo = typeof assignedTo === "string" ? assignedTo.trim() : undefined;

    const shouldPaginate = trimmedProjectId === undefined || limit !== undefined;
    let pageNumber = 1;
    let limitNumber = 0;

    if (shouldPaginate) {
        const effectiveLimit = limit !== undefined ? limit : 15;
        pageNumber = Number(page);
        limitNumber = Number(effectiveLimit);

        if (
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(limitNumber) ||
            pageNumber < 1 ||
            limitNumber < 1
        ) {
            throw new ApiError(400, "Invalid pagination parameters");
        }
    }

    const buildEmptyResult = () => ({
        tasks: [],
        pagination: {
            page: pageNumber,
            limit: shouldPaginate ? limitNumber : 0,
            total: 0,
            totalPages: 0
        }
    });

    if (trimmedTeamId !== undefined) {
        if (!mongoose.isValidObjectId(trimmedTeamId)) {
            throw new ApiError(400, "Invalid teamId");
        }

        const teamMembership = await TeamMember.findOne({
            user: userId,
            team: trimmedTeamId,
            leftAt: null
        });
        if (!teamMembership) {
            throw new ApiError(403, "Not allowed");
        }
    }

    if (trimmedProjectId !== undefined) {
        if (!mongoose.isValidObjectId(trimmedProjectId)) {
            throw new ApiError(400, "Invalid projectId");
        }

        const projectDoc = await Project.findById(trimmedProjectId);
        if (!projectDoc) {
            throw new ApiError(404, "Project not found");
        }

        const member = await TeamMember.findOne({
            user: userId,
            team: projectDoc.team,
            leftAt: null
        });
        if (!member) {
            throw new ApiError(403, "Not allowed");
        }

        if (trimmedTeamId !== undefined && projectDoc.team.toString() !== trimmedTeamId) {
            return buildEmptyResult();
        }

        projectIds = [projectDoc._id];
    } else if (trimmedTeamId !== undefined) {
        const projectFilter = showArchived
            ? { team: trimmedTeamId }
            : { team: trimmedTeamId, archivedAt: null };
        const teamProjects = await Project.find(projectFilter).select("_id");
        if (teamProjects.length === 0) {
            return buildEmptyResult();
        }
        projectIds = teamProjects.map((doc) => doc._id);
    } else {
        const memberships = await TeamMember.find({ user: userId, leftAt: null });
        if (memberships.length === 0) {
            return buildEmptyResult();
        }

        const teamIds = memberships.map((doc) => doc.team);
        const projectFilter = showArchived
            ? { team: { $in: teamIds } }
            : { team: { $in: teamIds }, archivedAt: null };
        const projectDocs = await Project.find(projectFilter).select("_id");
        if (projectDocs.length === 0) {
            return buildEmptyResult();
        }
        projectIds = projectDocs.map((doc) => doc._id);
    }

    if (typeof status === "string" && status.trim()) {
        filter.status = status.trim();
    }
    if (typeof priority === "string" && priority.trim()) {
        filter.priority = priority.trim();
    }
    if (trimmedAssignedTo !== undefined) {
        if (!mongoose.isValidObjectId(trimmedAssignedTo)) {
            throw new ApiError(400, "Invalid assignedTo");
        }
        filter.assignedTo = trimmedAssignedTo;
    }
    if (typeof search === "string" && search.trim()) {
        filter.name = {
            $regex: escapeRegex(search.trim()),
            $options: "i"
        };
    }

    if (typeof sortBy === "string" && sortBy.trim()) {
        const trimmedSortBy = sortBy.trim();
        const direction = typeof order === "string" && order.trim() === "asc" ? 1 : -1;
        sort[trimmedSortBy] = direction;
        if (trimmedSortBy !== "_id") {
            sort._id = 1;
        }
    }

    const queryFilter = {
        project: { $in: projectIds },
        ...archivedFilter,
        ...filter
    };

    const tasksQuery = Task.find(queryFilter)
        .populate(TASK_POPULATE_FIELDS)
        .sort(sort);

    if (shouldPaginate) {
        const skip = (pageNumber - 1) * limitNumber;
        tasksQuery.skip(skip).limit(limitNumber);

        const [tasks, total] = await Promise.all([
            tasksQuery,
            Task.countDocuments(queryFilter)
        ]);

        return {
            tasks,
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                total,
                totalPages: total === 0 ? 0 : Math.ceil(total / limitNumber)
            }
        };
    }

    const tasks = await tasksQuery;
    const total = tasks.length;

    return {
        tasks,
        pagination: {
            page: 1,
            limit: total,
            total,
            totalPages: total > 0 ? 1 : 0
        }
    };
};

const getOneTask = async (userId, taskId) => {
    const task = await Task.findById(taskId);
    if (!task) {
        throw new ApiError(404, "Task not found");
    }

    const projectDoc = await Project.findById(task.project);
    if (!projectDoc) {
        throw new ApiError(404, "Project not found");
    }

    const member = await TeamMember.findOne({
        user: userId,
        team: projectDoc.team,
        leftAt: null
    });
    if (!member) {
        throw new ApiError(403, "Not allowed");
    }

    await task.populate(TASK_POPULATE_FIELDS);
    return task;
};

const updateTask = async (userId, taskId, updateData) => {
    const taskDoc = await Task.findById(taskId);
    if (!taskDoc) {
        throw new ApiError(404, "Task not found");
    }

    const projectDoc = await Project.findById(taskDoc.project);
    if (!projectDoc) {
        throw new ApiError(404, "Project not found");
    }

    const member = await TeamMember.findOne({
        user: userId,
        team: projectDoc.team,
        leftAt: null
    });
    if (!member) {
        throw new ApiError(403, "Not allowed");
    }

    const isCreator = taskDoc.createdBy.toString() === userId.toString();
    const isAssignee = Boolean(taskDoc.assignedTo) && taskDoc.assignedTo.toString() === userId.toString();
    const isTeamAdminOrOwner = member.role === "ADMIN" || member.role === "OWNER";

    if (!isCreator && !isAssignee && !isTeamAdminOrOwner) {
        throw new ApiError(403, "Not allowed");
    }

    await ensureTeamNotArchived(projectDoc.team, "Cannot update tasks in an archived team");
    assertProjectNotArchived(projectDoc, "Cannot update tasks in an archived project");

    if (taskDoc.archivedAt !== null) {
        throw new ApiError(409, "Cannot update an archived task");
    }

    await ensureActiveAssignee(updateData.assignedTo, projectDoc.team);

    const session = await mongoose.startSession();
    let updatedTask;
    let shouldNotifyAssignee = false;
    let notifyAssigneeId = null;

    try {
        await session.withTransaction(async () => {
            shouldNotifyAssignee = false;
            notifyAssigneeId = null;

            const liveMember = await TeamMember.findOne({ user: userId, team: projectDoc.team, leftAt: null }).session(session);
            if (!liveMember) {
                throw new ApiError(403, "Not allowed");
            }
            const liveProject = await Project.findById(projectDoc._id).session(session);
            if (!liveProject) {
                throw new ApiError(404, "Project not found");
            }
            const liveTeam = await Team.findById(projectDoc.team).session(session);
            if (!liveTeam) {
                throw new ApiError(404, "The team doesn't exist");
            }
            if (liveTeam.archivedAt !== null) {
                throw new ApiError(409, "Cannot update tasks in an archived team");
            }
            assertProjectNotArchived(liveProject, "Cannot update tasks in an archived project");

            const previousTask = await Task.findOneAndUpdate(
                { _id: taskId, archivedAt: null },
                updateData,
                { returnDocument: "before", runValidators: true, session }
            );

            if (!previousTask) {
                throw new ApiError(409, "Cannot update an archived task");
            }

            const nextTask = await Task.findById(taskId).session(session);
            const oldAssigneeId = extractRefId(previousTask.assignedTo);
            const newAssigneeId = extractRefId(nextTask.assignedTo);

            const changes = Object.keys(updateData).reduce((acc, currentField) => {
                if (currentField === "assignedTo") {
                    if (oldAssigneeId !== newAssigneeId) {
                        acc.assignedTo = {
                            oldValue: oldAssigneeId,
                            newValue: newAssigneeId
                        };
                    }
                    return acc;
                }

                if (!valuesAreEqual(previousTask[currentField], nextTask[currentField])) {
                    acc[currentField] = {
                        oldValue: previousTask[currentField],
                        newValue: nextTask[currentField]
                    };
                }
                return acc;
            }, {});

            if (Object.keys(changes).length > 0) {
                await activityService.createActivity(
                    {
                        actor: userId,
                        action: "TASK_UPDATED",
                        entityType: "Task",
                        entityId: previousTask._id,
                        team: projectDoc.team,
                        metadata: {
                            changes
                        }
                    },
                    session
                );
            }

            if (newAssigneeId && oldAssigneeId !== newAssigneeId) {
                await activityService.createActivity(
                    {
                        actor: userId,
                        action: "TASK_ASSIGNED",
                        entityType: "Task",
                        entityId: nextTask._id,
                        team: projectDoc.team,
                        metadata: {
                            assignedTo: newAssigneeId
                        }
                    },
                    session
                );

                if (newAssigneeId !== userId.toString()) {
                    shouldNotifyAssignee = true;
                    notifyAssigneeId = newAssigneeId;
                }
            }

            await nextTask.populate(TASK_POPULATE_FIELDS);
            updatedTask = nextTask;
        });
    } finally {
        await session.endSession();
    }

    if (shouldNotifyAssignee && notifyAssigneeId) {
        try {
            await notificationService.createNotification({
                recipient: notifyAssigneeId,
                type: "TASK_ASSIGNED",
                message: `You were assigned to the task "${updatedTask.name}"`,
                relatedId: updatedTask._id
            });
        } catch (error) {
            console.error("Failed to create task reassignment notification:", {
                taskId: updatedTask._id?.toString(),
                recipientId: notifyAssigneeId,
                error: error.message
            });
        }
    }

    return updatedTask;
};

const archiveTask = async (userId, taskId) => {
    const { taskDoc, projectDoc } = await resolveAdminTaskContext(userId, taskId, {
        teamArchivedMessage: "Cannot archive tasks in an archived team",
        projectArchivedMessage: "Cannot archive tasks in an archived project"
    });

    if (taskDoc.archivedAt !== null) {
        throw new ApiError(409, "Task is already archived");
    }

    const session = await mongoose.startSession();
    let archivedTask;

    try {
        await session.withTransaction(async () => {
            const liveAdmin = await TeamMember.findOne({
                user: userId,
                team: projectDoc.team,
                leftAt: null,
                role: { $in: ["ADMIN", "OWNER"] }
            }).session(session);

            if (!liveAdmin) {
                throw new ApiError(403, "Not allowed");
            }
            const liveProject = await Project.findById(projectDoc._id).session(session);
            if (!liveProject) {
                throw new ApiError(404, "Project not found");
            }
            const liveTeam = await Team.findById(projectDoc.team).session(session);
            if (!liveTeam) {
                throw new ApiError(404, "The team doesn't exist");
            }
            if (liveTeam.archivedAt !== null) {
                throw new ApiError(409, "Cannot archive tasks in an archived team");
            }
            assertProjectNotArchived(liveProject, "Cannot archive tasks in an archived project");

            archivedTask = await Task.findOneAndUpdate(
                { _id: taskId, archivedAt: null },
                { $set: { archivedAt: new Date() } },
                { returnDocument: "after", runValidators: true, session }
            );

            if (!archivedTask) {
                throw new ApiError(409, "Task is already archived");
            }

            await activityService.createActivity(
                {
                    actor: userId,
                    action: "TASK_ARCHIVED",
                    entityType: "Task",
                    entityId: archivedTask._id,
                    team: projectDoc.team
                },
                session
            );
        });
    } finally {
        await session.endSession();
    }

    return archivedTask;
};

const restoreTask = async (userId, taskId) => {
    const { taskDoc, projectDoc } = await resolveAdminTaskContext(userId, taskId, {
        teamArchivedMessage: "Cannot restore tasks in an archived team",
        projectArchivedMessage: "Cannot restore tasks in an archived project"
    });

    if (taskDoc.archivedAt === null) {
        throw new ApiError(409, "Task is not archived");
    }

    const session = await mongoose.startSession();
    let restoredTask;

    try {
        await session.withTransaction(async () => {
            const liveAdmin = await TeamMember.findOne({
                user: userId,
                team: projectDoc.team,
                leftAt: null,
                role: { $in: ["ADMIN", "OWNER"] }
            }).session(session);

            if (!liveAdmin) {
                throw new ApiError(403, "Not allowed");
            }
            const liveProject = await Project.findById(projectDoc._id).session(session);
            if (!liveProject) {
                throw new ApiError(404, "Project not found");
            }
            const liveTeam = await Team.findById(projectDoc.team).session(session);
            if (!liveTeam) {
                throw new ApiError(404, "The team doesn't exist");
            }
            if (liveTeam.archivedAt !== null) {
                throw new ApiError(409, "Cannot restore tasks in an archived team");
            }
            assertProjectNotArchived(liveProject, "Cannot restore tasks in an archived project");

            restoredTask = await Task.findOneAndUpdate(
                { _id: taskId, archivedAt: { $ne: null } },
                { $set: { archivedAt: null } },
                { returnDocument: "after", runValidators: true, session }
            ).populate(TASK_POPULATE_FIELDS);

            if (!restoredTask) {
                throw new ApiError(409, "Task is not archived");
            }

            await activityService.createActivity(
                {
                    actor: userId,
                    action: "TASK_RESTORED",
                    entityType: "Task",
                    entityId: restoredTask._id,
                    team: projectDoc.team
                },
                session
            );
        });
    } finally {
        await session.endSession();
    }

    return restoredTask;
};

module.exports = {
    createTask,
    getAllTasks,
    getOneTask,
    updateTask,
    archiveTask,
    restoreTask
};