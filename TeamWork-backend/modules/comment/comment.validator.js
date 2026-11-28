const ApiError = require("../../utils/ApiError");

const validateComment = (req, res, next) => {
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const { taskId, text } = body;
    const allowedFields = ["taskId", "text"];

    const valid = Object.keys(body).every(field =>
        allowedFields.includes(field)
    );

    if (!valid) {
        throw new ApiError(400, "Invalid field");
    }

    if (!taskId || typeof taskId !== "string" || !taskId.trim()) {
        throw new ApiError(400, "Task ID is required");
    }

    if (typeof text !== "string" || !text.trim()) {
        throw new ApiError(400, "Comment text is required");
    }

    if (text.trim().length > 2000) {
        throw new ApiError(400, "Comment must be 2000 characters or fewer");
    }

    next();
};

const validateCommentUpdate = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Invalid request body");
  }

  const allowedFields = ["text"];

  const valid = Object.keys(body).every((field) =>
    allowedFields.includes(field)
  );

  if (!valid) {
    throw new ApiError(400, "Invalid field");
  }

  const { text } = body;

  if (typeof text !== "string" || !text.trim()) {
    throw new ApiError(400, "Comment text is required");
  }

  if (text.trim().length > 2000) {
    throw new ApiError(400, "Comment must be 2000 characters or fewer");
  }

  req.body.text = text.trim();

  next();
};
module.exports = {validateComment, validateCommentUpdate};