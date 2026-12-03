const mongoose = require("mongoose");
const {
    sendValidationError,
    isPlainObject,
    hasOnlyAllowedFields,
    parseAndValidateIsoDate
} = require("../../utils/validationHelpers");

const ALLOWED_TASK_STATUSES = ["TODO", "IN_PROGRESS", "COMPLETED"];
const ALLOWED_TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
const ALLOWED_SORT_FIELDS = ["name", "dueDate", "priority", "status", "createdAt", "updatedAt"];
const ALLOWED_SORT_ORDERS = ["asc", "desc"];
const MAX_DESCRIPTION_LENGTH = 2000;

const CREATE_ALLOWED_FIELDS = [
    "name",
    "description",
    "projectId",
    "assignedTo",
    "status",
    "priority",
    "dueDate"
];

const UPDATE_ALLOWED_FIELDS = [
    "name",
    "description",
    "assignedTo",
    "status",
    "priority",
    "dueDate"
];

const ALLOWED_QUERY_PARAMS = [
    "projectId",
    "teamId",
    "status",
    "priority",
    "assignedTo",
    "search",
    "sortBy",
    "order",
    "archived",
    "page",
    "limit"
];

const isPositiveIntegerInput = (value) => {
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) {
            return false;
        }
        return Number(trimmed) >= 1;
    }

    return Number.isInteger(value) && value >= 1;
};

const validateAndNormalizeTaskFields = (req, res) => {
    const { name, description, assignedTo, status, priority, dueDate } = req.body;

    if (name !== undefined) {
        if (typeof name !== "string" || name.trim() === "") {
            sendValidationError(res, "Invalid task name");
            return false;
        }
        req.body.name = name.trim();
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            sendValidationError(res, "Invalid description");
            return false;
        }
        const trimmedDescription = description.trim();
        if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
            sendValidationError(res, `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`);
            return false;
        }
        req.body.description = trimmedDescription;
    }

    if (assignedTo !== undefined && assignedTo !== null) {
        if (typeof assignedTo !== "string" || !mongoose.isValidObjectId(assignedTo.trim())) {
            sendValidationError(res, "Invalid assignedTo");
            return false;
        }
        req.body.assignedTo = assignedTo.trim();
    }

    if (status !== undefined) {
        if (typeof status !== "string" || !ALLOWED_TASK_STATUSES.includes(status.trim())) {
            sendValidationError(res, "Invalid status");
            return false;
        }
        req.body.status = status.trim();
    }

    if (priority !== undefined) {
        if (typeof priority !== "string" || !ALLOWED_TASK_PRIORITIES.includes(priority.trim())) {
            sendValidationError(res, "Invalid priority");
            return false;
        }
        req.body.priority = priority.trim();
    }

    if (dueDate !== undefined) {
        const validDueDate = parseAndValidateIsoDate(dueDate);
        if (!validDueDate) {
            sendValidationError(res, "Invalid dueDate");
            return false;
        }
        req.body.dueDate = validDueDate;
    }

    return true;
};

/**
 * Validate route parameter :taskId as a MongoDB ObjectId.
 */
const validateTaskIdParam = (req, res, next) => {
    const { taskId } = req.params;
    if (typeof taskId !== "string" || !mongoose.isValidObjectId(taskId.trim())) {
        return sendValidationError(res, "Invalid taskId");
    }

    req.params.taskId = taskId.trim();
    next();
};

/**
 * Validate and normalize payload for creating a task.
 */
const validateTask = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(req.body, CREATE_ALLOWED_FIELDS)) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { name, projectId, dueDate } = req.body;

    if (name === undefined) {
        return sendValidationError(res, "Task name is required");
    }

    if (projectId === undefined) {
        return sendValidationError(res, "projectId is required");
    }

    if (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId.trim())) {
        return sendValidationError(res, "Invalid projectId");
    }
    req.body.projectId = projectId.trim();

    if (dueDate === undefined) {
        return sendValidationError(res, "dueDate is required");
    }

    if (!validateAndNormalizeTaskFields(req, res)) {
        return;
    }

    next();
};

/**
 * Validate and normalize payload for updating a task.
 */
const validateTaskUpdate = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (Object.keys(req.body).length === 0) {
        return sendValidationError(res, "At least one field must be provided to update");
    }

    if (!hasOnlyAllowedFields(req.body, UPDATE_ALLOWED_FIELDS)) {
        return sendValidationError(res, "Invalid field in request body");
    }

    if (!validateAndNormalizeTaskFields(req, res)) {
        return;
    }

    next();
};

/**
 * Validate query parameters on GET /api/v1/tasks without mutating Express 5 req.query.
 */
const validateTaskQuery = (req, res, next) => {
    const queryKeys = Object.keys(req.query);
    if (!queryKeys.every((key) => ALLOWED_QUERY_PARAMS.includes(key))) {
        return sendValidationError(res, "Invalid query parameter");
    }

    const {
        page,
        limit,
        status,
        priority,
        assignedTo,
        search,
        sortBy,
        order,
        projectId,
        teamId,
        archived
    } = req.query;

    if (projectId !== undefined && (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId.trim()))) {
        return sendValidationError(res, "Invalid projectId");
    }

    if (teamId !== undefined && (typeof teamId !== "string" || !mongoose.isValidObjectId(teamId.trim()))) {
        return sendValidationError(res, "Invalid teamId");
    }

    if (status !== undefined && (typeof status !== "string" || !ALLOWED_TASK_STATUSES.includes(status.trim()))) {
        return sendValidationError(res, "Invalid status");
    }

    if (priority !== undefined && (typeof priority !== "string" || !ALLOWED_TASK_PRIORITIES.includes(priority.trim()))) {
        return sendValidationError(res, "Invalid priority");
    }

    if (assignedTo !== undefined && (typeof assignedTo !== "string" || !mongoose.isValidObjectId(assignedTo.trim()))) {
        return sendValidationError(res, "Invalid assignedTo");
    }

    if (search !== undefined && typeof search !== "string") {
        return sendValidationError(res, "Invalid search");
    }

    if (archived !== undefined && (typeof archived !== "string" || !["true", "false"].includes(archived.trim()))) {
        return sendValidationError(res, "Invalid archived filter");
    }

    if (sortBy !== undefined && (typeof sortBy !== "string" || !ALLOWED_SORT_FIELDS.includes(sortBy.trim()))) {
        return sendValidationError(res, "Invalid sort field");
    }

    if (order !== undefined && (typeof order !== "string" || !ALLOWED_SORT_ORDERS.includes(order.trim()))) {
        return sendValidationError(res, "Invalid sort order");
    }

    if (page !== undefined && !isPositiveIntegerInput(page)) {
        return sendValidationError(res, "Invalid pagination parameters");
    }

    if (limit !== undefined && !isPositiveIntegerInput(limit)) {
        return sendValidationError(res, "Invalid pagination parameters");
    }

    next();
};

module.exports = {
    validateTaskIdParam,
    validateTask,
    validateTaskUpdate,
    validateTaskQuery
};