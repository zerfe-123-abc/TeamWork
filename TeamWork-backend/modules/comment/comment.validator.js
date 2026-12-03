const mongoose = require("mongoose");
const {
    sendValidationError,
    isPlainObject,
    hasOnlyAllowedFields
} = require("../../utils/validationHelpers");

const MAX_COMMENT_LENGTH = 2000;

const validateTaskIdParam = (req, res, next) => {
    const { taskId } = req.params;

    if (typeof taskId !== "string" || !mongoose.isValidObjectId(taskId.trim())) {
        return sendValidationError(res, "Invalid taskId");
    }

    req.params.taskId = taskId.trim();
    next();
};

const validateCommentIdParam = (req, res, next) => {
    const { commentId } = req.params;

    if (typeof commentId !== "string" || !mongoose.isValidObjectId(commentId.trim())) {
        return sendValidationError(res, "Invalid commentId");
    }

    req.params.commentId = commentId.trim();
    next();
};

const validateAndNormalizeCommentText = (req, res) => {
    const { text } = req.body;

    if (typeof text !== "string" || !text.trim()) {
        sendValidationError(res, "Comment text is required");
        return false;
    }

    const trimmedText = text.trim();
    if (trimmedText.length > MAX_COMMENT_LENGTH) {
        sendValidationError(res, `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`);
        return false;
    }

    req.body.text = trimmedText;
    return true;
};

const validateComment = (req, res, next) => {
    const body = req.body;

    if (!isPlainObject(body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(body, ["taskId", "text"])) {
        return sendValidationError(res, "Invalid field");
    }

    const { taskId } = body;

    if (typeof taskId !== "string" || !taskId.trim()) {
        return sendValidationError(res, "Task ID is required");
    }

    const trimmedTaskId = taskId.trim();
    if (!mongoose.isValidObjectId(trimmedTaskId)) {
        return sendValidationError(res, "Invalid taskId");
    }
    req.body.taskId = trimmedTaskId;

    if (!validateAndNormalizeCommentText(req, res)) {
        return;
    }

    next();
};

const validateCommentUpdate = (req, res, next) => {
    const body = req.body;

    if (!isPlainObject(body)) {
        return sendValidationError(res, "Invalid request body");
    }

    if (!hasOnlyAllowedFields(body, ["text"])) {
        return sendValidationError(res, "Invalid field");
    }

    if (!validateAndNormalizeCommentText(req, res)) {
        return;
    }

    next();
};

module.exports = {
    validateTaskIdParam,
    validateCommentIdParam,
    validateComment,
    validateCommentUpdate
};