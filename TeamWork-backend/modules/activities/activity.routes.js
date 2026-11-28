const express = require('express');
const authenticate = require('../../middleware/auth.middleware');
const { readActivities } = require('./activity.controller');
const router = express.Router();

router.get('/', authenticate, readActivities);

module.exports = router;