const express = require('express');

const authenticate = require('../../middleware/auth.middleware');
const {
    validateNotificationQuery,
    validateNotificationIdParam
} = require('./notification.validator');

const {
    readNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require('./notification.controller');

const router = express.Router();

router.get('/', authenticate, validateNotificationQuery, readNotifications);

router.patch('/read-all', authenticate, markAllNotificationsAsRead);

router.patch('/:notificationId', authenticate, validateNotificationIdParam, markNotificationAsRead);

module.exports = router;