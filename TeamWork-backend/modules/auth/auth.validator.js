const registerValidator = (req, res, next) => {
    const { name, email, password } = req.body;

    if (!name || typeof name !== "string") {
        return res.status(400).json({
            success: false,
            message: "Name is required"
        });
    }

    if (!email || typeof email !== "string") {
        return res.status(400).json({
            success: false,
            message: "Valid email is required"
        });
    }

    if (!password || typeof password !== "string" || password.length < 4) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 4 characters"
        });
    }
    next();
}
module.exports = {
    registerValidator
}