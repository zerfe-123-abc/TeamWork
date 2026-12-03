const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../auth/user.model');
const ApiError = require('../../utils/ApiError');

const formatUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email
});

const normalizeEmail = (email) => email.trim().toLowerCase();

const registerUser = async ({ name, email, password }) => {
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
        name: name.trim(),
        email: normalizeEmail(email),
        passwordHash
    });

    return user;
};

const userLogin = async ({ email, password }) => {
    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
        throw new ApiError(401, "Incorrect email or password");
    }
    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordCorrect) {
        throw new ApiError(401, "Incorrect email or password");
    }
    const payload = { userId: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

    return {
        token,
        user: formatUser(user)
    };
};

const getMe = async (userOrId) => {
    if (userOrId && typeof userOrId === 'object' && userOrId._id) {
        return formatUser(userOrId);
    }

    const user = await User.findById(userOrId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    return formatUser(user);
};

const updateProfile = async (userId, { name, email }) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const normalizedEmail = email !== undefined ? normalizeEmail(email) : undefined;

    if (normalizedEmail && user.email !== normalizedEmail) {
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            throw new ApiError(409, 'Email already exists');
        }
    }
    if (name !== undefined) {
        user.name = name.trim();
    }
    if (normalizedEmail !== undefined) {
        user.email = normalizedEmail;
    }
    await user.save();

    return formatUser(user);
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
    const user = await User.findById(userId).select('+passwordHash');

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const isPasswordCorrect = await bcrypt.compare(
        currentPassword,
        user.passwordHash
    );

    if (!isPasswordCorrect) {
        throw new ApiError(401, "Current password is incorrect");
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    user.passwordHash = newPasswordHash;

    await user.save();

    return true;
};

module.exports = {
    registerUser,
    userLogin,
    getMe,
    updateProfile,
    changePassword
}