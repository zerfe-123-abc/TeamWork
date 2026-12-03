const mongoose = require("mongoose");

const ALLOWED_PROJECT_STATUSES = ["PLANNING", "ACTIVE", "COMPLETED"];
const CREATE_ALLOWED_FIELDS = ["name", "description", "teamId", "dueDate", "status"];
const UPDATE_ALLOWED_FIELDS = ["name", "description", "status", "dueDate"];
const ISO_DATE_TIME_REGEX =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-](\d{2}):(\d{2}))?)?$/;

const sendValidationError = (res, message) =>
    res.status(400).json({
        success: false,
        message
    });

const isPlainObject = (value) =>
    Boolean(value) && typeof value === "object" && !Array.isArray(value);

const hasOnlyAllowedFields = (body, allowedFields) =>
    Object.keys(body).every((key) => allowedFields.includes(key));

const isValidCalendarDate = (year, month, day) => {
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }

    // Verify Date.UTC does not roll over impossible calendar dates such as 2026-02-31.
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    return (
        utcDate.getUTCFullYear() === year &&
        utcDate.getUTCMonth() === month - 1 &&
        utcDate.getUTCDate() === day
    );
};

const parseAndValidateDueDate = (value) => {
    if (typeof value !== "string") {
        return null;
    }

    const trimmed = value.trim();
    const match = ISO_DATE_TIME_REGEX.exec(trimmed);
    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (!isValidCalendarDate(year, month, day)) {
        return null;
    }

    if (match[4] !== undefined) {
        const hour = Number(match[4]);
        const minute = Number(match[5]);
        const second = match[6] !== undefined ? Number(match[6]) : 0;

        if (hour > 23 || minute > 59 || second > 59) {
            return null;
        }

        if (match[7] !== undefined) {
            const offsetHour = Number(match[7]);
            const offsetMinute = Number(match[8]);
            if (offsetHour > 23 || offsetMinute > 59) {
                return null;
            }
        }
    }

    if (Number.isNaN(new Date(trimmed).getTime())) {
        return null;
    }

    return trimmed;
};

const validateAndNormalizeProjectFields = (req, res) => {
    const { name, description, status, dueDate } = req.body;

    if (name !== undefined) {
        if (typeof name !== "string" || name.trim() === "") {
            sendValidationError(res, "Invalid project name");
            return false;
        }
        req.body.name = name.trim();
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            sendValidationError(res, "Invalid description");
            return false;
        }
        req.body.description = description.trim();
    }

    if (status !== undefined) {
        if (typeof status !== "string") {
            sendValidationError(res, "Invalid status");
            return false;
        }
        const trimmedStatus = status.trim();
        if (!ALLOWED_PROJECT_STATUSES.includes(trimmedStatus)) {
            sendValidationError(res, "Invalid status");
            return false;
        }
        req.body.status = trimmedStatus;
    }

    if (dueDate !== undefined) {
        const validDueDate = parseAndValidateDueDate(dueDate);
        if (!validDueDate) {
            sendValidationError(res, "Invalid dueDate");
            return false;
        }
        req.body.dueDate = validDueDate;
    }

    return true;
};

/**
 * Validate route parameter :projectId as a MongoDB ObjectId.
 */
const validateProjectIdParam = (req, res, next) => {
    const { projectId } = req.params;
    if (typeof projectId !== "string" || !mongoose.isValidObjectId(projectId.trim())) {
        return sendValidationError(res, "Invalid projectId");
    }

    req.params.projectId = projectId.trim();
    next();
};

/**
 * Validate and normalize payload for creating a project.
 */
const validateProject = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(req.body, CREATE_ALLOWED_FIELDS)) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { name, teamId, dueDate } = req.body;

    if (name === undefined) {
        return sendValidationError(res, "Project name is required");
    }

    if (teamId === undefined) {
        return sendValidationError(res, "teamId is required");
    }

    if (typeof teamId !== "string" || !mongoose.isValidObjectId(teamId.trim())) {
        return sendValidationError(res, "Invalid teamId");
    }
    req.body.teamId = teamId.trim();

    if (dueDate === undefined) {
        return sendValidationError(res, "dueDate is required");
    }

    if (!validateAndNormalizeProjectFields(req, res)) {
        return;
    }

    next();
};

/**
 * Validate and normalize payload for updating a project.
 */
const validateProjectUpdate = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (Object.keys(req.body).length === 0) {
        return sendValidationError(res, "At least one field must be provided to update");
    }

    if (!hasOnlyAllowedFields(req.body, UPDATE_ALLOWED_FIELDS)) {
        return sendValidationError(res, "Invalid field in request body");
    }

    if (!validateAndNormalizeProjectFields(req, res)) {
        return;
    }

    next();
};

module.exports = {
    validateProjectIdParam,
    validateProject,
    validateProjectUpdate
};