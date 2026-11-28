const { register, login, me, updateUserProfile, updateUserPassword } = require('../auth/auth.controller');
const { registerValidator } = require('../auth/auth.validator');
const authenticate = require('../../middleware/auth.middleware');

const express = require('express');
const router = express.Router();

router.get('/me', authenticate, me);
router.post('/register', registerValidator, register);
router.post('/login', login);
router.patch('/profile', authenticate, updateUserProfile);
router.patch('/password', authenticate, updateUserPassword);

module.exports = router;