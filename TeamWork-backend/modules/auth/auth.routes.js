const { register, login, me, updateUserProfile, updateUserPassword } = require('../auth/auth.controller');
const {
    registerValidator,
    loginValidator,
    updateProfileValidator,
    changePasswordValidator
} = require('../auth/auth.validator');
const authenticate = require('../../middleware/auth.middleware');

const express = require('express');
const router = express.Router();

router.get('/me', authenticate, me);
router.post('/register', registerValidator, register);
router.post('/login', loginValidator, login);
router.patch('/profile', authenticate, updateProfileValidator, updateUserProfile);
router.patch('/password', authenticate, changePasswordValidator, updateUserPassword);

module.exports = router;