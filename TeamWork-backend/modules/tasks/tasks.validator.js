const ApiError = require("../../utils/ApiError");

const validateTask = (req, res, next) => {
    const { name, projectId, status, priority, dueDate } = req.body;

    if (name === undefined || projectId === undefined || dueDate === undefined) {
        return res.status(400).json({
            success: false,
            message: "Fill all required fields"
        })
    }
    if (typeof name !== "string" || name.trim() === "") {
        return res.status(400).json({
            success: false,
            message: "Invalid name"
        })
    }
    if (typeof dueDate !== "string" || dueDate.trim() === "") {
        return res.status(400).json({
            success: false,
            message: "Invalid Date"
        })
    }
    const allowedFields = ["name", "description", "projectId", "assignedTo", "status", "priority", "dueDate"];
    const valid = Object.keys(req.body).every(field => allowedFields.includes(field));

    if (!valid) {
        return res.status(403).json({
            success: false,
            message: "Invalid field"
        })
    }

    const allowedStatus = ["TODO", "IN_PROGRESS", "COMPLETED"];
    if (status !== undefined) {
        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status"
            })
        }
    }
    const allowedPriority = ["LOW", "MEDIUM", "HIGH"];
    if (priority !== undefined) {
        if (!allowedPriority.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority"
            })
        }
    }
    next()
}
const validateTaskUpdate = (req, res, next) => {
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new ApiError(400, "Invalid request body");
    }

    const fields = Object.keys(body);

    if (fields.length === 0) {
        throw new ApiError(400, "No fields to update");
    }

    const allowedFields = [
        "name",
        "description",
        "assignedTo",
        "status",
        "priority",
        "dueDate"
    ];

    const isValid = fields.every(field =>
        allowedFields.includes(field)
    );

    if (!isValid) {
        throw new ApiError(400, "Invalid field in request body");
    }

    next();
};
const validateSort = (req, res, next) => {
    const allowedSortFields = [
        "name",
        "dueDate",
        "priority",
        "status",
        "createdAt"
    ];
    const allowedOrder = ['asc', 'desc'];

    const {sortBy, order} = req.query;
    if(sortBy){
        const isValid = allowedSortFields.includes(sortBy);
        if(!isValid){
            throw new ApiError(400, "Invalid sort field")
        }
    }

    if(order){
        if(!allowedOrder.includes(order)){
            throw new ApiError(400, "Invalid order")
        }
    }
     next()
}
module.exports = { validateTask, validateTaskUpdate }