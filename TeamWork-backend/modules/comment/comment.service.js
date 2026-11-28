const Project = require("../projects/project.model");
const Task = require("../tasks/tasks.model");
const TeamMember = require("../teams/teamMember.model");
const Team = require("../../modules/teams/team.model");
const ApiError = require("../../utils/ApiError");
const Comment = require("./comment.model");
const { createNotification } = require("../notifications/notification.service");
const { createActivity } = require("../activities/activity.service");

const addComment = async (userId, commentData) => {
  const { taskId, text } = commentData;

  const taskDoc = await Task.findOne({ _id: taskId, archivedAt: null });
  if (!taskDoc) {
    throw new ApiError(404, "task not found")
  }
  const projectDoc = await Project.findOne({ _id: taskDoc.project, archivedAt: null });
  if (!projectDoc) {
    throw new ApiError(404, "project not found")
  }
  const member = await TeamMember.findOne({ team: projectDoc.team, user: userId, leftAt: null });
  if (!member) {
    throw new ApiError(403, "Not allowed to comment")
  }

  const comment = await Comment.create({
    task: taskId,
    author: userId,
    text,
  });

  await createActivity({
    actor: userId,
    action: 'COMMENT_CREATED',
    entityType: "Comment",
    entityId: comment._id,
    team: projectDoc.team,
    metadata: {
      task: comment.task
    }
  })

  if (taskDoc.assignedTo) {
    if (taskDoc.assignedTo.toString() !== comment.author.toString()) {
      await createNotification({
        recipient: taskDoc.assignedTo,
        type: 'TASK_COMMENT',
        message: `You have a new comment on the task "${taskDoc.name}"`,
        relatedId: taskDoc._id
      });
    }
  }

  return comment;
};
const getAllComments = async (userId, taskId) => {
  const taskDoc = await Task.findOne({ _id: taskId, archivedAt: null });
  if (!taskDoc) {
    throw new ApiError(404, "task not found")
  }
  const projectDoc = await Project.findOne({ _id: taskDoc.project, archivedAt: null });
  if (!projectDoc) {
    throw new ApiError(404, "project not found")
  }

  const member = await TeamMember.findOne({ team: projectDoc.team, user: userId, leftAt: null });
  if (!member) {
    throw new ApiError(403, "Not allowed to comment")
  }

  const comments = await Comment.find({ task: taskId, deletedAt: null }).populate('author', 'name email').sort({ createdAt: 1 });

  return comments;
}
const updateComment = async (userId, commentId, text) => {
  const comment = await Comment.findOne({
    _id: commentId,
    deletedAt: null,
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.author.toString() !== userId.toString()) {
    throw new ApiError(403, "You can only edit your own comments");
  }
  const oldText = comment.text;

  comment.text = text;
  await comment.save();

  const taskDoc = await Task.findOne({
    _id: comment.task,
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


  if (oldText !== comment.text) {

    await createActivity({
      actor: userId,
      action: 'COMMENT_UPDATED',
      entityType: "Comment",
      entityId: comment._id,
      team: projectDoc.team,
      metadata: {
        changes: {
          text: {
            oldValue: oldText,
            newValue: comment.text
          }
        }
      }
    })

  }
  return comment;
};
const deleteComment = async (userId, commentId) => {
  const comment = await Comment.findOne({
    _id: commentId,
    deletedAt: null,
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.author.toString() !== userId.toString()) {
    throw new ApiError(403, "You can only delete your own comments");
  }

  comment.deletedAt = new Date();
  await comment.save();

  const taskDoc = await Task.findOne({
    _id: comment.task,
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

  await createActivity({
    actor: userId,
    action: 'COMMENT_DELETED',
    entityType: "Comment",
    entityId: comment._id,
    team: projectDoc.team
  })

  return comment;
};
module.exports = { addComment, getAllComments, updateComment, deleteComment };