const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../auth/user.model');
const ApiError = require('../../utils/ApiError');

const registerUser = async ({ name, email, password }) => {
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
        name,
        email,
        passwordHash
    });

    return user;

}
const userLogin = async ({ email, password }) => {
    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(401, "Incorrect email or password");
    }
    const ispasswordCorrect = await bcrypt.compare(password, user.passwordHash);
    if (!ispasswordCorrect) {
        throw new ApiError(401, "Incorrect email or password");
    }
    const payload = { userId: user._id };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

    return token;
}

const getMe = async (userId) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    return {
        id: user._id,
        name: user.name,
        email: user.email
    };
};

const updateProfile = async (userId, { name, email }) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found')
    }

    if (email && user.email !== email) {
        const existingUser = await User.findOne({ email })
        if (existingUser) {
            throw new ApiError(400, 'Email already exists')
        }
    }
    if (name !== undefined) {
        user.name = name;
    }
    if (email !== undefined) {
        user.email = email;
    }
    await user.save();

    return {
        id: user._id,
        name: user.name,
        email: user.email
    };
}
const changePassword = async (userId, { currentPassword, newPassword }) => {
    const user = await User.findById(userId);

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