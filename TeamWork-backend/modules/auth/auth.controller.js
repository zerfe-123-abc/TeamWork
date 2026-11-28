const { registerUser, userLogin, getMe, updateProfile, changePassword } = require('../auth/auth.service');

const register = async (req, res) => {
    const user = await registerUser(req.body);

    res.status(201).json({
        success: true,
        data: {
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        }
    })
}
const login = async (req, res) => {
    const token = await userLogin(req.body);

    res.status(200).json({
        success: true,
        data: {
            token: token
        }
    })
}
const me = async (req, res) => {
    const userId = req.user._id;

    const user = await getMe(userId);

    res.status(200).json({
        success: true,
        data: { user }
    });
}
const updateUserProfile = async (req, res) => {
    const userId = req.user._id;
    const { name, email } = req.body;

    const user = await updateProfile(userId, { name, email })

    res.status(200).json({
        success: true,
        data: {
            user
        }
    })
}
const updateUserPassword = async (req, res) => {
    const userId = req.user._id;

    await changePassword(userId, req.body);

    res.status(200).json({
        success: true,
        message: "Password changed successfully"
    });
};
module.exports = {
    register,
    login,
    me,
    updateUserProfile,
    updateUserPassword
}