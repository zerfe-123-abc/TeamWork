const Notification = require("./notification.model");
const ApiError = require("../../utils/ApiError");

const createNotification = async (notificationData) => {
    const notification = await Notification.create(notificationData);

    return notification;
};

const getNotifications = async (userId) => {
    const notifications = await Notification.find({
        recipient: userId
    }).sort({
        createdAt: -1
    });

    return notifications;
};

const markAsRead = async (userId, notificationId) => {
    const notification = await Notification.findOne({
        _id: notificationId,
        recipient: userId
    });

    if (!notification) {
        throw new ApiError(404, "Notification not found");
    }

    // Already read
    if (!notification.readAt) {
        notification.readAt = new Date();
        await notification.save();
    }

    return notification;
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