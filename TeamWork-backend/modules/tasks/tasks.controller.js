const { createTask, getAllTasks, getOneTask, updateTask, archiveTask, restoreTask } = require("./tasks.service");

const pickAllowedFields = (source, allowedFields) =>
    allowedFields.reduce((acc, field) => {
        if (source[field] !== undefined) {
            acc[field] = source[field];
        }
        return acc;
    }, {});

const create = async (req, res) => {
    const userId = req.user._id;
    const taskData = pickAllowedFields(req.body, [
        "name",
        "description",
        "projectId",
        "assignedTo",
        "status",
        "priority",
        "dueDate"
    ]);

    const task = await createTask(userId, taskData);

    res.status(201).json({
        success: true,
        data: { task }
    });
};

const getTasks = async (req, res) => {
    const userId = req.user._id;
    const query = req.query;
    const { tasks, pagination } = await getAllTasks(userId, query);

    res.status(200).json({
        success: true,
        data: { tasks, pagination }
    });
};

const getTask = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    const task = await getOneTask(userId, taskId);

    res.status(200).json({
        success: true,
        data: { task }
    });
};

const update = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;
    const updateData = pickAllowedFields(req.body, [
        "name",
        "description",
        "assignedTo",
        "status",
        "priority",
        "dueDate"
    ]);

    const updatedTask = await updateTask(userId, taskId, updateData);

    res.status(200).json({
        success: true,
        data: { updatedTask }
    });
};

const archive = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    await archiveTask(userId, taskId);

    res.status(200).json({
        success: true,
        message: "Task deleted successfully"
    });
};

const restore = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    const restoredTask = await restoreTask(userId, taskId);

    res.status(200).json({
        success: true,
        message: "Task restored successfully",
        data: { restoredTask }
    });
};

module.exports = { create, getTasks, getTask, update, archive, restore };