const express = require('express');

const authenticate = require('../../middleware/auth.middleware');

const {
    readNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require('./notification.controller');

const router = express.Router();

router.get('/', authenticate, readNotifications);

router.patch('/read-all', authenticate, markAllNotificationsAsRead);

router.patch('/:notificationId', authenticate, markNotificationAsRead);

module.exports = router;