const express = require('express');
const authenticate = require('../../middleware/auth.middleware');
const { getDashBoard } = require('./dashboard.controller');
const router = express.Router();

router.get('/', authenticate, getDashBoard);

module.exports = router;