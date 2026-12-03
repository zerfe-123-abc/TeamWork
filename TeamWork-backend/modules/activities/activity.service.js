const mongoose = require("mongoose");
const ApiError = require("../../utils/ApiError");
const { isPositiveIntegerInput } = require("../../utils/validationHelpers");
const { parseActivityActionsParam } = require("./activity.validator");
const TeamMember = require("../teams/teamMember.model");
const Project = require("../projects/project.model");
const Task = require("../tasks/tasks.model");
const Comment = require("../comment/comment.model");
const Activity = require("./activity.model");

const DEFAULT_ACTIVITY_PAGE = 1;
const DEFAULT_ACTIVITY_LIMIT = 20;
const MAX_ACTIVITY_LIMIT = 100;

const createActivity = async (activityData, session = null) => {
    const activity = await Activity.create(
        [activityData],
        session ? { session } : {}
    );
    return activity[0];
};

const getProjectActivityFilter = async (userId, projectId) => {
    if (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId.trim())) {
        throw new ApiError(400, "Invalid projectId");
    }

    const projectDoc = await Project.findById(projectId.trim());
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

    const projectTasks = await Task.find({ project: projectDoc._id })
        .select("_id")
        .lean();
    const projectTaskIds = projectTasks.map((task) => task._id);

    const projectComments = projectTaskIds.length > 0
        ? await Comment.find({ task: { $in: projectTaskIds } })
            .select("_id")
            .lean()
        : [];
    const projectCommentIds = projectComments.map((comment) => comment._id);

    const entityFilters = [
        { entityType: "Project", entityId: projectDoc._id }
    ];
    if (projectTaskIds.length > 0) {
        entityFilters.push({ entityType: "Task", entityId: { $in: projectTaskIds } });
    }
    if (projectCommentIds.length > 0) {
        entityFilters.push({ entityType: "Comment", entityId: { $in: projectCommentIds } });
    }

    return {
        team: projectDoc.team,
        $or: entityFilters
    };
};

const enrichCommentActivities = async (activities) => {
    if (!Array.isArray(activities) || activities.length === 0) {
        return [];
    }

    const plainActivities = activities.map((act) =>
        typeof act.toObject === "function" ? act.toObject() : { ...act }
    );

    const missingCommentIds = plainActivities
        .filter(
            (act) =>
                act.entityType === "Comment" &&
                act.entityId &&
                !act.metadata?.task
        )
        .map((act) => act.entityId);

    if (missingCommentIds.length === 0) {
        return plainActivities;
    }

    const comments = await Comment.find({ _id: { $in: missingCommentIds } })
        .select("_id task")
        .lean();

    if (comments.length === 0) {
        return plainActivities;
    }

    const resolvedTaskIds = [...new Set(
        comments
            .map((comment) => comment.task)
            .filter(Boolean)
            .map((taskId) => taskId.toString())
    )];

    const existingTasks = resolvedTaskIds.length > 0
        ? await Task.find({ _id: { $in: resolvedTaskIds } })
            .select("_id")
            .lean()
        : [];
    const existingTaskIdSet = new Set(existingTasks.map((task) => task._id.toString()));

    const commentTaskMap = new Map();
    for (const comment of comments) {
        if (comment.task && existingTaskIdSet.has(comment.task.toString())) {
            commentTaskMap.set(comment._id.toString(), comment.task);
        }
    }

    return plainActivities.map((act) => {
        if (act.entityType !== "Comment" || !act.entityId || act.metadata?.task) {
            return act;
        }

        const resolvedTaskId = commentTaskMap.get(act.entityId.toString());
        if (!resolvedTaskId) {
            return act;
        }

        return {
            ...act,
            metadata: {
                ...(act.metadata && typeof act.metadata === "object" ? act.metadata : {}),
                task: resolvedTaskId
            }
        };
    });
};

const getActivities = async (userId, query = {}) => {
    const {
        page = DEFAULT_ACTIVITY_PAGE,
        limit = DEFAULT_ACTIVITY_LIMIT,
        projectId,
        actions
    } = query;

    if (!isPositiveIntegerInput(page) || !isPositiveIntegerInput(limit)) {
        throw new ApiError(400, "Invalid pagination parameters");
    }

    const pageNo = Number(page);
    const limitNo = Number(limit);

    if (limitNo > MAX_ACTIVITY_LIMIT) {
        throw new ApiError(400, `Limit must not exceed ${MAX_ACTIVITY_LIMIT}`);
    }

    let parsedActions = null;
    if (actions !== undefined) {
        parsedActions = parseActivityActionsParam(actions);
        if (!parsedActions) {
            throw new ApiError(400, "Invalid actions filter");
        }
    }

    let filter;

    if (projectId !== undefined) {
        filter = await getProjectActivityFilter(userId, projectId);
    } else {
        const memberships = await TeamMember.find({ user: userId, leftAt: null });
        if (memberships.length === 0) {
            return {
                activities: [],
                pagination: {
                    page: pageNo,
                    limit: limitNo,
                    total: 0,
                    totalPages: 0
                }
            };
        }

        const teamIds = memberships.map((membership) => membership.team);
        filter = { team: { $in: teamIds } };
    }

    if (parsedActions) {
        filter.action =
            parsedActions.length === 1
                ? parsedActions[0]
                : { $in: parsedActions };
    }

    const skip = (pageNo - 1) * limitNo;
    const [rawActivities, total] = await Promise.all([
        Activity.find(filter)
            .populate("actor", "name email")
            .populate("team", "name")
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limitNo)
            .lean(),
        Activity.countDocuments(filter)
    ]);
    const activities = await enrichCommentActivities(rawActivities);
    const totalPages = Math.ceil(total / limitNo);

    return {
        activities,
        pagination: {
            page: pageNo,
            limit: limitNo,
            total,
            totalPages
        }
    };
};

module.exports = { createActivity, getActivities };