const jwt = require('jsonwebtoken');
const User = require('../modules/auth/user.model');
const ApiError = require('../utils/ApiError');

const authenticate =async (req, res, next) => {

    const token = req.headers.authorization;
    if(!token || !token.startsWith("Bearer")){
        return res.status(400).json({
            success: false,
            message: "You should be authenticated"
        })
    }
    
    const decoded = jwt.verify(token.split(" ")[1], process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);
    if(!user){
        throw new ApiError(401, "Invalid or expired token")
    }

    req.user = user;

    next();
}
module.exports = authenticate;