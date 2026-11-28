const authenticate = require('../../middleware/auth.middleware');
const express = require('express');
const {validateComment, validateCommentUpdate} = require('./comment.validator');
const { createComment, getComments, update, removeComment } = require('./comment.controller');
const router = express.Router();

router.post('/', authenticate, validateComment, createComment);
router.get('/:taskId', authenticate, getComments);
router.patch('/:commentId', authenticate, validateCommentUpdate, update );
router.delete('/:commentId', authenticate, removeComment);

module.exports = router