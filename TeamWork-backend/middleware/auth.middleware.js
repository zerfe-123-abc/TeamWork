const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const ApiError = require('../utils/ApiError');

const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (
        !authHeader ||
        typeof authHeader !== "string" ||
        !authHeader.startsWith("Bearer ")
    ) {
        return res.status(401).json({
            success: false,
            message: "You should be authenticated"
        });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({
            success: false,
            message: "You should be authenticated"
        });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).select("-passwordHash");
    if (!user) {
        throw new ApiError(401, "Invalid or expired token");
    }

    req.user = user;

    next();
};
module.exports = authenticate;