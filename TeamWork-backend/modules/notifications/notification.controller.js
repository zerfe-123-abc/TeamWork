const {
    getNotifications,
    markAsRead,
    markAllAsRead
} = require("./notification.service");

const readNotifications = async (req, res) => {
    const userId = req.user._id;

    const { notifications, pagination, unreadCount } = await getNotifications(
        userId,
        req.query
    );

    res.status(200).json({
        success: true,
        data: {
            notifications,
            pagination,
            unreadCount
        }
    });
};

const markNotificationAsRead = async (req, res) => {
    const userId = req.user._id;
    const notificationId = req.params.notificationId;

    const notification = await markAsRead(
        userId,
        notificationId
    );

    res.status(200).json({
        success: true,
        data: {
            notification
        }
    });
};

const markAllNotificationsAsRead = async (req, res) => {
    const userId = req.user._id;

    await markAllAsRead(userId);

    res.status(200).json({
        success: true,
        message: "All notifications marked as read"
    });
};

module.exports = {
    readNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
};