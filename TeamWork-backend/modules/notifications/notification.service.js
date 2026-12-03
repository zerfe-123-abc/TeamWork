const Notification = require("./notification.model");
const ApiError = require("../../utils/ApiError");
const { MAX_NOTIFICATION_LIMIT } = require("./notification.validator");

const DEFAULT_NOTIFICATION_LIMIT = 20;

const createNotification = async (notificationData) => {
    const notification = await Notification.create(notificationData);

    return notification;
};

const getNotifications = async (userId, query = {}) => {
    const { page = 1, limit = DEFAULT_NOTIFICATION_LIMIT, unread } = query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
        !Number.isInteger(pageNumber) ||
        !Number.isInteger(limitNumber) ||
        pageNumber < 1 ||
        limitNumber < 1 ||
        limitNumber > MAX_NOTIFICATION_LIMIT
    ) {
        throw new ApiError(400, "Invalid pagination parameters");
    }

    const onlyUnread = typeof unread === "string" && unread.trim() === "true";
    const unreadFilter = { recipient: userId, readAt: null };
    const listFilter = onlyUnread ? unreadFilter : { recipient: userId };

    const skip = (pageNumber - 1) * limitNumber;
    const notificationsQuery = Notification.find(listFilter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNumber);

    let notifications;
    let total;
    let unreadCount;

    if (onlyUnread) {
        [notifications, unreadCount] = await Promise.all([
            notificationsQuery,
            Notification.countDocuments(unreadFilter)
        ]);
        total = unreadCount;
    } else {
        [notifications, total, unreadCount] = await Promise.all([
            notificationsQuery,
            Notification.countDocuments(listFilter),
            Notification.countDocuments(unreadFilter)
        ]);
    }

    return {
        notifications,
        pagination: {
            page: pageNumber,
            limit: limitNumber,
            total,
            totalPages: total === 0 ? 0 : Math.ceil(total / limitNumber)
        },
        unreadCount
    };
};

const markAsRead = async (userId, notificationId) => {
    const updatedNotification = await Notification.findOneAndUpdate(
        {
            _id: notificationId,
            recipient: userId,
            readAt: null
        },
        {
            $set: { readAt: new Date() }
        },
        { returnDocument: "after" }
    );

    if (updatedNotification) {
        return updatedNotification;
    }

    const existingNotification = await Notification.findOne({
        _id: notificationId,
        recipient: userId
    });

    if (!existingNotification) {
        throw new ApiError(404, "Notification not found");
    }

    return existingNotification;
};

const markAllAsRead = async (userId) => {
    await Notification.updateMany(
        {
            recipient: userId,
            readAt: null
        },
        {
            $set: {
                readAt: new Date()
            }
        }
    );

    return true;
};

module.exports = {
    createNotification,
    getNotifications,
    markAsRead,
    markAllAsRead
};