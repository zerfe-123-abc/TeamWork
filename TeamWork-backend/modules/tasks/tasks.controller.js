const { createTask, getAllTasks, getOneTask, updateTask, archiveTask } = require("./tasks.service");

const create = async (req, res) => {
    const userId = req.user._id;
    const taskData = req.body;

    const task = await createTask(userId, taskData);

    res.status(201).json({
        success: true,
        data: {task}
    });
}
const getTasks = async (req, res) => {
    const userId = req.user._id;
    const query = req.query;
    const tasks = await getAllTasks(userId, query);

    res.status(200).json({
        success: true,
        data: {tasks}
    })
}
const getTask = async ( req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    const task = await getOneTask(userId, taskId);

    res.status(200).json({
        success: true,
        data: {task}
    })
}
const update = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;
    const updateData = req.body;

    const updatedTask = await updateTask(userId, taskId, updateData);

    res.status(200).json({
        success: true,
        data:{updatedTask}
    })

}
const archive = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    await archiveTask(userId, taskId);

    res.status(200).json({
        success: true,
        message: "Task deleted successfully"
    })
}

module.exports = { create, getTasks, getTask, update, archive};