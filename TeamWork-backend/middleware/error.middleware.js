const errorMiddleware = (err, req, res, next) => {
    console.error(err);

    // 1. MongoDB duplicate key error
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0];

        return res.status(409).json({
            success: false,
            message: `${field || "Field"} already exists`
        });
    }

    // 2. Mongoose validation error
    if (err.name === "ValidationError") {
        const messages = Object.values(err.errors).map(
            (error) => error.message
        );

        return res.status(400).json({
            success: false,
            message: messages.join(", ")
        });
    }

    // 3. Invalid MongoDB ObjectId
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: `Invalid ${err.path || "value"}`
        });
    }

    // 4. JWT errors
    if (err.name === "JsonWebTokenError") {
        return res.status(401).json({
            success: false,
            message: "Invalid authentication token"
        });
    }

    if (err.name === "TokenExpiredError") {
        return res.status(401).json({
            success: false,
            message: "Authentication token has expired"
        });
    }

    // 5. Custom application errors
    return res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
};

module.exports = errorMiddleware;