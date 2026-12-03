const mongoose = require("mongoose");
const {
    sendValidationError,
    isPositiveIntegerInput
} = require("../../utils/validationHelpers");

const ALLOWED_QUERY_PARAMS = ["page", "limit", "unread"];
const MAX_NOTIFICATION_LIMIT = 50;

const validateNotificationQuery = (req, res, next) => {
    const queryKeys = Object.keys(req.query);
    if (!queryKeys.every((key) => ALLOWED_QUERY_PARAMS.includes(key))) {
        return sendValidationError(res, "Invalid query parameter");
    }

    const { page, limit, unread } = req.query;

    if (page !== undefined) {
        if (typeof page !== "string" || !isPositiveIntegerInput(page)) {
            return sendValidationError(res, "Invalid pagination parameters");
        }
    }

    if (limit !== undefined) {
        if (typeof limit !== "string" || !isPositiveIntegerInput(limit)) {
            return sendValidationError(res, "Invalid pagination parameters");
        }
        if (Number(limit.trim()) > MAX_NOTIFICATION_LIMIT) {
            return sendValidationError(
                res,
                `Limit must not exceed ${MAX_NOTIFICATION_LIMIT}`
            );
        }
    }

    if (unread !== undefined) {
        if (typeof unread !== "string" || !["true", "false"].includes(unread.trim())) {
            return sendValidationError(res, "Invalid unread filter");
        }
    }

    next();
};

const validateNotificationIdParam = (req, res, next) => {
    const { notificationId } = req.params;

    if (typeof notificationId !== "string" || !mongoose.isValidObjectId(notificationId.trim())) {
        return sendValidationError(res, "Invalid notificationId");
    }

    req.params.notificationId = notificationId.trim();
    next();
};

module.exports = {
    MAX_NOTIFICATION_LIMIT,
    validateNotificationQuery,
    validateNotificationIdParam
};
