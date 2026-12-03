const authenticate = require('../../middleware/auth.middleware');
const express = require('express');
const {
    validateTaskIdParam,
    validateCommentIdParam,
    validateComment,
    validateCommentUpdate
} = require('./comment.validator');
const { createComment, getComments, update, removeComment } = require('./comment.controller');
const router = express.Router();

router.post('/', authenticate, validateComment, createComment);
router.get('/:taskId', authenticate, validateTaskIdParam, getComments);
router.patch('/:commentId', authenticate, validateCommentIdParam, validateCommentUpdate, update);
router.delete('/:commentId', authenticate, validateCommentIdParam, removeComment);

module.exports = router;