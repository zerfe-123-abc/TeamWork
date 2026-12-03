const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_MEMBER_ROLES = ["ADMIN", "MEMBER"];

const sendValidationError = (res, message) =>
    res.status(400).json({
        success: false,
        message
    });

const isPlainObject = (value) =>
    Boolean(value) && typeof value === "object" && !Array.isArray(value);

const hasOnlyAllowedFields = (body, allowedFields) =>
    Object.keys(body).every((field) => allowedFields.includes(field));

const validateTeamNameField = (req, res) => {
    if (!isPlainObject(req.body)) {
        sendValidationError(res, "Invalid request body");
        return false;
    }

    if (Object.keys(req.body).length === 0) {
        sendValidationError(res, "Team name is required");
        return false;
    }

    if (!hasOnlyAllowedFields(req.body, ["name"])) {
        sendValidationError(res, "Invalid field in request body");
        return false;
    }

    const { name } = req.body;
    if (typeof name !== "string" || !name.trim()) {
        sendValidationError(res, "Team name is required");
        return false;
    }

    req.body.name = name.trim();
    return true;
};

/**
 * Validate and normalize payload for creating a team.
 */
const validateCreateTeam = (req, res, next) => {
    if (!validateTeamNameField(req, res)) {
        return;
    }

    next();
};

/**
 * Validate and normalize payload for updating a team.
 */
const validateUpdateTeam = (req, res, next) => {
    if (!validateTeamNameField(req, res)) {
        return;
    }

    next();
};

/**
 * Validate and normalize payload for creating a team invitation.
 */
const validateCreateInvitation = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (Object.keys(req.body).length === 0) {
        return sendValidationError(res, "Valid email is required");
    }

    if (!hasOnlyAllowedFields(req.body, ["email"])) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { email } = req.body;
    if (typeof email !== "string") {
        return sendValidationError(res, "Valid email is required");
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return sendValidationError(res, "Valid email is required");
    }

    req.body.email = normalizedEmail;
    next();
};

/**
 * Validate payload for updating a team member's role.
 */
const validateRole = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(req.body, ["role"])) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { role } = req.body;

    if (typeof role !== "string" || !role.trim()) {
        return sendValidationError(res, "Role is required");
    }

    const normalizedRole = role.trim();
    if (!ALLOWED_MEMBER_ROLES.includes(normalizedRole)) {
        return sendValidationError(res, "Invalid role");
    }

    req.body.role = normalizedRole;
    next();
};

/**
 * Validate payload for transferring team ownership.
 */
const validateTransferOwnership = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(req.body, ["newOwnerId"])) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { newOwnerId } = req.body;
    if (typeof newOwnerId !== "string" || !newOwnerId.trim()) {
        return sendValidationError(res, "newOwnerId is required");
    }

    const trimmedId = newOwnerId.trim();
    if (!mongoose.isValidObjectId(trimmedId)) {
        return sendValidationError(res, "Invalid newOwnerId");
    }

    req.body.newOwnerId = trimmedId;
    next();
};

module.exports = {
    validateCreateTeam,
    validateUpdateTeam,
    validateCreateInvitation,
    validateRole,
    validateTransferOwnership
};