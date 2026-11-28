const Project = require("../projects/project.model")
const ApiError = require("../../utils/ApiError");
const TeamMember = require("../teams/teamMember.model");
const Task = require("./tasks.model");
const { createNotification } = require("../notifications/notification.service");
const { createActivity } = require("../activities/activity.service");

const createTask = async (userId, taskData) => {
     const projectDoc = await Project.findOne({ _id: taskData.projectId, archivedAt: null });
     if (!projectDoc) {
          throw new ApiError(404, "Not found");
     }

     const teamMember = await TeamMember.findOne({ user: userId, team: projectDoc.team, leftAt: null });
     if (!teamMember) {
          throw new ApiError(403, "Not allowed")
     }

     if (taskData.assignedTo !== undefined) {
          const memberDoc = await TeamMember.findOne({ user: taskData.assignedTo, team: projectDoc.team, leftAt: null });
          if (!memberDoc) {
               throw new ApiError(403, "Not allowed")
          }
     }

     const task = await Task.create({
          ...taskData,
          project: taskData.projectId,
          createdBy: userId
     });
     await createActivity({
          actor: userId,
          action: 'TASK_CREATED',
          entityType: 'Task',
          entityId: task._id,
          team: projectDoc.team
     })
     if (taskData.assignedTo !== undefined) {
          await Promise.all([
               createNotification({
                    recipient: taskData.assignedTo,
                    type: 'TASK_ASSIGNED',
                    message: `You were assigned to the task "${task.name}"`,
                    relatedId: task._id
               }),
               createActivity({
                    actor: userId,
                    action: 'TASK_ASSIGNED',
                    entityType: 'Task',
                    entityId: task._id,
                    team: projectDoc.team,
                    metadata: {
                         assignedTo: taskData.assignedTo
                    }
               })
          ])
     }


     return task;
}
const getAllTasks = async (userId, query = {}) => {
     let filter = {};
     let sort = {};

     const memberDoc = await TeamMember.find({ user: userId, leftAt: null });
     if (memberDoc.length === 0) {
          throw new ApiError(403, "Not alllowed")
     }
     const teamIds = memberDoc.map(doc => doc.team);
     const projectDoc = await Project.find({ team: { $in: teamIds }, archivedAt: null });
     if (projectDoc.length === 0) {
          return []
     }
     const projectIds = projectDoc.map(doc => doc._id);

     const { status, priority, search, sortBy, order, page = 1, limit = 15 } = query;
     if (status) {
          filter.status = status
     }
     if (priority) {
          filter.priority = priority
     }
     if (search) {
          filter.name = {
               $regex: search,
               $options: "i"
          }
     }

     if (sortBy) {
          const direction = order === 'asc' ? 1 : -1;
          sort[sortBy] = direction;
     }
     const pageNumber = Number(page);
     const limitNumber = Number(limit);

     if (
          !Number.isInteger(pageNumber) ||
          !Number.isInteger(limitNumber) ||
          pageNumber < 1 ||
          limitNumber < 1
     ) {
          throw new ApiError(400, "Invalid pagination parameters");
     }

     const skip = (pageNumber - 1) * limitNumber;

     const task = await Task.find({ project: { $in: projectIds }, archivedAt: null, ...filter })
          .populate('project', 'name team')
          .populate('assignedTo', 'name email')
          .populate('createdBy', 'name email')
          .sort(sort).skip(skip).limit(limitNumber);

     return task
}
const getOneTask = async (userId, taskId) => {
     const task = await Task.findOne({ _id: taskId, archivedAt: null });
     if (!task) {
          throw new ApiError(404, "Task not found")
     }
     const projectDoc = await Project.findOne({ _id: task.project, archivedAt: null });
     if (!projectDoc) {
          throw new ApiError(404, "Project not found")
     }
     const member = await TeamMember.findOne({ user: userId, team: projectDoc.team, leftAt: null });
     if (!member) {
          throw new ApiError(403, "Not allowed")
     }
     await task.populate('project', 'name team');
     await task.populate('assignedTo', 'name email');
     await task.populate('createdBy', 'name email');
     return task
}
const updateTask = async (userId, taskId, updateData) => {
     const taskDoc = await Task.findOne({ _id: taskId, archivedAt: null });
     if (!taskDoc) {
          throw new ApiError(404, "Task not found");
     }
     const isCreator = taskDoc.createdBy.toString() === userId.toString();
     const isAssignee = taskDoc.assignedTo && taskDoc.assignedTo.toString() === userId.toString();

     const projectDoc = await Project.findOne({ _id: taskDoc.project, archivedAt: null });
     if (!projectDoc) {
          throw new ApiError(404, "Project not found");
     }
     const allowedMember = await TeamMember.findOne({ user: userId, team: projectDoc.team, leftAt: null, role: { $in: ['ADMIN', 'OWNER'] } });
     if (!isCreator && !isAssignee && !allowedMember) {
          throw new ApiError(403, "Not allowed")
     }
     if (updateData.assignedTo !== undefined && updateData.assignedTo !== null) {
          const activeAssignee = await TeamMember.findOne({ user: updateData.assignedTo, team: projectDoc.team, leftAt: null });
          if (!activeAssignee) {
               throw new ApiError(400, "Assignee must be an active member of this team");
          }
     }
     const updatedTask = await Task.findByIdAndUpdate(taskId,
          updateData, { new: true, runValidators: true });

     const valuesAreEqual = (oldValue, newValue) => {
          if (oldValue == null && newValue == null) return true;

          if (oldValue == null || newValue == null) return false;

          return oldValue.toString() === newValue.toString();
     };
     const updatedFields = Object.keys(updateData).filter(field => field !== 'assignedTo');
     const changes = updatedFields.reduce((acc, currentField) => {
          if (!valuesAreEqual(taskDoc[currentField], updatedTask[currentField])) {
               acc[currentField] = {
                    oldValue: taskDoc[currentField],
                    newValue: updatedTask[currentField]
               }
          }
          return acc
     }, {})

     if (Object.keys(changes).length > 0) {
          await createActivity({
               actor: userId,
               action: 'TASK_UPDATED',
               entityType: 'Task',
               entityId: taskDoc._id,
               team: projectDoc.team,
               metadata: {
                    changes
               }
          })
     }
     if (updateData.assignedTo !== undefined && updateData.assignedTo !== null) {
          if (taskDoc.assignedTo?.toString() !== updateData.assignedTo.toString()) {
               await Promise.all([
                    createNotification({
                         recipient: updateData.assignedTo,
                         type: 'TASK_ASSIGNED',
                         message: `You were assigned to the task "${updatedTask.name}"`,
                         relatedId: updatedTask._id
                    }),
                    createActivity({
                         actor: userId,
                         action: 'TASK_ASSIGNED',
                         entityType: 'Task',
                         entityId: updatedTask._id,
                         team: projectDoc.team,
                         metadata: {
                              assignedTo: updateData.assignedTo
                         }
                    })
               ])
          }

     }
     return updatedTask;
}
const archiveTask = async (userId, taskId) => {
     const taskDoc = await Task.findOne({
          _id: taskId,
          archivedAt: null
     });

     if (!taskDoc) {
          throw new ApiError(404, "Task not found");
     }

     const projectDoc = await Project.findOne({
          _id: taskDoc.project,
          archivedAt: null
     });

     if (!projectDoc) {
          throw new ApiError(404, "Project not found");
     }

     const allowedMember = await TeamMember.findOne({
          user: userId,
          team: projectDoc.team,
          leftAt: null,
          role: { $in: ["ADMIN", "OWNER"] }
     });

     if (!allowedMember) {
          throw new ApiError(403, "Not allowed");
     }

     const archivedTask = await Task.findByIdAndUpdate(
          taskId,
          { archivedAt: new Date() },
          { new: true, runValidators: true }
     );

     await createActivity({
          actor: userId,
          action: 'TASK_ARCHIVED',
          entityType: 'Task',
          entityId: archivedTask._id,
          team: projectDoc.team,

     })

     return archivedTask;
};
module.exports = {
     createTask,
     getAllTasks,
     getOneTask,
     updateTask,
     archiveTask
}