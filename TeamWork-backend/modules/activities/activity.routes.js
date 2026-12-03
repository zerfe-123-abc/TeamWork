const express = require('express');
const authenticate = require('../../middleware/auth.middleware');
const { validateActivityQuery } = require('./activity.validator');
const { readActivities } = require('./activity.controller');
const router = express.Router();

router.get('/', authenticate, validateActivityQuery, readActivities);

module.exports = router;