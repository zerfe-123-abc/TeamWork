const authenticate = require('../../middleware/auth.middleware');

const express = require('express');
const { validateTaskIdParam, validateTask, validateTaskUpdate, validateTaskQuery } = require('./tasks.validator');
const { create, getTasks, getTask, update, archive, restore } = require('./tasks.controller');
const router = express.Router();

router.post('/', authenticate, validateTask, create);
router.get('/', authenticate, validateTaskQuery, getTasks);
router.get('/:taskId', authenticate, validateTaskIdParam, getTask);
router.patch('/:taskId', authenticate, validateTaskIdParam, validateTaskUpdate, update);
router.delete('/:taskId', authenticate, validateTaskIdParam, archive);
router.patch('/:taskId/restore', authenticate, validateTaskIdParam, restore);

module.exports = router;