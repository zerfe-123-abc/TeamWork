const mongoose = require("mongoose");
const {
    sendValidationError,
    isPositiveIntegerInput
} = require("../../utils/validationHelpers");

const ALLOWED_QUERY_PARAMS = ["page", "limit", "projectId", "actions"];
const MAX_ACTIVITY_LIMIT = 100;
const ALLOWED_ACTIVITY_ACTIONS = [
    "TASK_CREATED",
    "TASK_UPDATED",
    "TASK_ASSIGNED",
    "TASK_ARCHIVED",
    "TASK_RESTORED",
    "PROJECT_CREATED",
    "PROJECT_UPDATED",
    "PROJECT_ARCHIVED",
    "PROJECT_RESTORED",
    "COMMENT_CREATED",
    "COMMENT_UPDATED",
    "COMMENT_DELETED",
    "TEAM_CREATED",
    "TEAM_UPDATED",
    "TEAM_ARCHIVED",
    "TEAM_UNARCHIVED",
    "INVITATION_CANCELLED",
    "MEMBER_JOINED",
    "MEMBER_ROLE_UPDATED",
    "MEMBER_LEFT",
    "MEMBER_REMOVED",
    "OWNERSHIP_TRANSFERRED"
];
const ALLOWED_ACTION_SET = new Set(ALLOWED_ACTIVITY_ACTIONS);

/**
 * Parse and validate a comma-separated activity actions query parameter.
 */
const parseActivityActionsParam = (rawActions) => {
    if (typeof rawActions !== "string" || !rawActions.trim()) {
        return null;
    }

    const parts = rawActions.split(",");
    const parsed = [];

    for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed || !ALLOWED_ACTION_SET.has(trimmed)) {
            return null;
        }
        parsed.push(trimmed);
    }

    return parsed.length > 0 ? [...new Set(parsed)] : null;
};

/**
 * Validate query parameters on GET /api/v1/activities without mutating req.query.
 */
const validateActivityQuery = (req, res, next) => {
    const queryKeys = Object.keys(req.query);
    if (!queryKeys.every((key) => ALLOWED_QUERY_PARAMS.includes(key))) {
        return sendValidationError(res, "Invalid query parameter");
    }

    const { page, limit, projectId, actions } = req.query;

    if (page !== undefined && (typeof page !== "string" || !isPositiveIntegerInput(page))) {
        return sendValidationError(res, "Invalid pagination parameters");
    }

    if (limit !== undefined) {
        if (typeof limit !== "string" || !isPositiveIntegerInput(limit)) {
            return sendValidationError(res, "Invalid pagination parameters");
        }
        if (Number(limit.trim()) > MAX_ACTIVITY_LIMIT) {
            return sendValidationError(
                res,
                `Limit must not exceed ${MAX_ACTIVITY_LIMIT}`
            );
        }
    }

    if (
        projectId !== undefined &&
        (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId.trim()))
    ) {
        return sendValidationError(res, "Invalid projectId");
    }

    if (actions !== undefined && !parseActivityActionsParam(actions)) {
        return sendValidationError(res, "Invalid actions filter");
    }

    next();
};

module.exports = {
    MAX_ACTIVITY_LIMIT,
    ALLOWED_ACTIVITY_ACTIONS,
    parseActivityActionsParam,
    validateActivityQuery
};
