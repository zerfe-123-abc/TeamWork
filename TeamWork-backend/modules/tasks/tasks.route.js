const authenticate = require('../../middleware/auth.middleware');

const express = require('express');
const { validateTask, validateTaskUpdate } = require('./tasks.validator');
const { create, getTasks, getTask, update, archive } = require('./tasks.controller');
const router = express.Router();

router.post('/', authenticate, validateTask, create );
router.get('/', authenticate, getTasks);
router.get('/:taskId', authenticate, getTask);
router.patch('/:taskId', authenticate, validateTaskUpdate, update);
router.delete('/:taskId', authenticate, archive);

module.exports = router;