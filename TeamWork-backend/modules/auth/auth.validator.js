const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const sendValidationError = (res, message) =>
    res.status(400).json({
        success: false,
        message
    });

const isPlainObject = (value) =>
    Boolean(value) && typeof value === "object" && !Array.isArray(value);

const validateNormalizedEmail = (email) => {
    if (typeof email !== "string") {
        return null;
    }

    const normalized = email.trim().toLowerCase();
    return EMAIL_REGEX.test(normalized) ? normalized : null;
};


const registerValidator = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    const { name, email, password } = req.body;

    if (typeof name !== "string" || !name.trim()) {
        return sendValidationError(res, "Name is required");
    }

    const normalizedEmail = validateNormalizedEmail(email);
    if (!normalizedEmail) {
        return sendValidationError(res, "Valid email is required");
    }

    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
        return sendValidationError(
            res,
            `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
        );
    }

    req.body.name = name.trim();
    req.body.email = normalizedEmail;

    next();
};


const loginValidator = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    const { email, password } = req.body;

    const normalizedEmail = validateNormalizedEmail(email);
    if (!normalizedEmail) {
        return sendValidationError(res, "Valid email is required");
    }

    if (typeof password !== "string" || !password) {
        return sendValidationError(res, "Password is required");
    }

    req.body.email = normalizedEmail;

    next();
};


const updateProfileValidator = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    const allowedFields = ["name", "email"];
    const fields = Object.keys(req.body);

    if (fields.length === 0) {
        return sendValidationError(
            res,
            "At least one field (name or email) must be provided"
        );
    }

    if (!fields.every((field) => allowedFields.includes(field))) {
        return sendValidationError(res, "Invalid field in request body");
    }

    const { name, email } = req.body;

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            return sendValidationError(res, "Name cannot be empty");
        }
        req.body.name = name.trim();
    }

    if (email !== undefined) {
        const normalizedEmail = validateNormalizedEmail(email);
        if (!normalizedEmail) {
            return sendValidationError(res, "Valid email is required");
        }
        req.body.email = normalizedEmail;
    }

    next();
};


const changePasswordValidator = (req, res, next) => {
    if (!isPlainObject(req.body)) {
        return sendValidationError(res, "Invalid request body");
    }

    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || !currentPassword) {
        return sendValidationError(res, "Current password is required");
    }

    if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
        return sendValidationError(
            res,
            `New password must be at least ${MIN_PASSWORD_LENGTH} characters`
        );
    }

    if (newPassword === currentPassword) {
        return sendValidationError(
            res,
            "New password must be different from current password"
        );
    }

    next();
};

module.exports = {
    registerValidator,
    loginValidator,
    updateProfileValidator,
    changePasswordValidator
};