const mongoose = require("mongoose");
const Team = require("../teams/team.model");
const Project = require("../projects/project.model");
const Task = require("../tasks/tasks.model");
const TeamMember = require("../teams/teamMember.model");
const { ensureTeamNotArchived } = require("../teams/teams.service");
const { assertProjectNotArchived } = require("../projects/project.guards");
const ApiError = require("../../utils/ApiError");
const Comment = require("./comment.model");
const notificationService = require("../notifications/notification.service");
const activityService = require("../activities/activity.service");

const COMMENT_AUTHOR_POPULATE = { path: "author", select: "name email" };

/**
 * Load task, project, and active team membership in an order that avoids leaking
 * task/project archive state to non-members or departed members.
 */
const resolveReadableTaskContext = async (
  userId,
  taskId,
  forbiddenMessage = "Not allowed"
) => {
  const taskDoc = await Task.findById(taskId);
  if (!taskDoc) {
    throw new ApiError(404, "Task not found");
  }

  const projectDoc = await Project.findById(taskDoc.project);
  if (!projectDoc) {
    throw new ApiError(404, "Project not found");
  }

  const member = await TeamMember.findOne({
    team: projectDoc.team,
    user: userId,
    leftAt: null,
  });

  if (!member) {
    throw new ApiError(403, forbiddenMessage);
  }

  return { taskDoc, projectDoc };
};

const assertActiveParentHierarchy = async (
  {
    userId,
    taskId,
    projectId,
    teamId,
    teamArchivedMessage,
    projectArchivedMessage,
    taskArchivedMessage,
  },
  session
) => {
  const memberDoc = await TeamMember.findOne({ team: teamId, user: userId, leftAt: null }).session(session);
  if (!memberDoc) {
    throw new ApiError(403, "Not allowed");
  }

  const taskDoc = await Task.findById(taskId).session(session);
  if (!taskDoc) {
    throw new ApiError(404, "Task not found");
  }

  const projectDoc = await Project.findById(projectId).session(session);
  if (!projectDoc) {
    throw new ApiError(404, "Project not found");
  }

  const teamDoc = await Team.findById(teamId).session(session);
  if (!teamDoc) {
    throw new ApiError(404, "The team doesn't exist");
  }

  if (teamDoc.archivedAt !== null) {
    throw new ApiError(409, teamArchivedMessage);
  }
  assertProjectNotArchived(projectDoc, projectArchivedMessage);
  if (taskDoc.archivedAt !== null) {
    throw new ApiError(409, taskArchivedMessage);
  }
};

const resolveWritableCommentContext = async (
  userId,
  commentId,
  { ownershipMessage, teamArchivedMessage, projectArchivedMessage, taskArchivedMessage }
) => {
  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  const taskDoc = await Task.findById(comment.task);
  if (!taskDoc) {
    throw new ApiError(404, "Task not found");
  }

  const projectDoc = await Project.findById(taskDoc.project);
  if (!projectDoc) {
    throw new ApiError(404, "Project not found");
  }

  const member = await TeamMember.findOne({
    team: projectDoc.team,
    user: userId,
    leftAt: null,
  });

  if (!member) {
    throw new ApiError(403, "Not allowed");
  }

  if (comment.deletedAt !== null) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.author.toString() !== userId.toString()) {
    throw new ApiError(403, ownershipMessage);
  }

  await ensureTeamNotArchived(projectDoc.team, teamArchivedMessage);
  assertProjectNotArchived(projectDoc, projectArchivedMessage);

  if (taskDoc.archivedAt !== null) {
    throw new ApiError(409, taskArchivedMessage);
  }

  return { comment, taskDoc, projectDoc };
};

const addComment = async (userId, commentData) => {
  const { taskId, text } = commentData;

  const { taskDoc, projectDoc } = await resolveReadableTaskContext(
    userId,
    taskId,
    "Not allowed to comment"
  );

  await ensureTeamNotArchived(
    projectDoc.team,
    "Cannot add comments in an archived team"
  );
  assertProjectNotArchived(
    projectDoc,
    "Cannot add comments in an archived project"
  );
  if (taskDoc.archivedAt !== null) {
    throw new ApiError(409, "Cannot add comments to an archived task");
  }

  const session = await mongoose.startSession();
  let comment;

  try {
    await session.withTransaction(async () => {
      await assertActiveParentHierarchy(
        {
          userId,
          taskId,
          projectId: projectDoc._id,
          teamId: projectDoc.team,
          teamArchivedMessage: "Cannot add comments in an archived team",
          projectArchivedMessage: "Cannot add comments in an archived project",
          taskArchivedMessage: "Cannot add comments to an archived task",
        },
        session
      );

      const createdComments = await Comment.create(
        [
          {
            task: taskId,
            author: userId,
            text,
          },
        ],
        { session }
      );
      comment = createdComments[0];

      await activityService.createActivity(
        {
          actor: userId,
          action: "COMMENT_CREATED",
          entityType: "Comment",
          entityId: comment._id,
          team: projectDoc.team,
          metadata: {
            task: comment.task,
          },
        },
        session
      );
    });
  } finally {
    await session.endSession();
  }

  await comment.populate(COMMENT_AUTHOR_POPULATE);

  if (taskDoc.assignedTo) {
    const assigneeId = taskDoc.assignedTo.toString();
    const authorId = comment.author?._id
      ? comment.author._id.toString()
      : comment.author.toString();

    if (assigneeId !== authorId) {
      try {
        await notificationService.createNotification({
          recipient: taskDoc.assignedTo,
          type: "TASK_COMMENT",
          message: `You have a new comment on the task "${taskDoc.name}"`,
          relatedId: taskDoc._id,
        });
      } catch (error) {
        console.error("Failed to create task comment notification:", {
          taskId: taskDoc._id?.toString(),
          commentId: comment._id?.toString(),
          recipientId: assigneeId,
          error: error.message,
        });
      }
    }
  }

  return comment;
};

const getAllComments = async (userId, taskId) => {
  await resolveReadableTaskContext(userId, taskId, "Not allowed to comment");

  const comments = await Comment.find({ task: taskId, deletedAt: null })
    .populate(COMMENT_AUTHOR_POPULATE)
    .sort({ createdAt: 1 });

  return comments;
};

const updateComment = async (userId, commentId, text) => {
  const { taskDoc, projectDoc } = await resolveWritableCommentContext(
    userId,
    commentId,
    {
      ownershipMessage: "You can only edit your own comments",
      teamArchivedMessage: "Cannot edit comments in an archived team",
      projectArchivedMessage: "Cannot edit comments in an archived project",
      taskArchivedMessage: "Cannot edit comments on an archived task",
    }
  );

  const session = await mongoose.startSession();
  let updatedComment;

  try {
    await session.withTransaction(async () => {
      await assertActiveParentHierarchy(
        {
          userId,
          taskId: taskDoc._id,
          projectId: projectDoc._id,
          teamId: projectDoc.team,
          teamArchivedMessage: "Cannot edit comments in an archived team",
          projectArchivedMessage: "Cannot edit comments in an archived project",
          taskArchivedMessage: "Cannot edit comments on an archived task",
        },
        session
      );

      const previousComment = await Comment.findOneAndUpdate(
        { _id: commentId, author: userId, deletedAt: null },
        { $set: { text } },
        { returnDocument: "before", runValidators: true, session }
      );

      if (!previousComment) {
        throw new ApiError(404, "Comment not found");
      }

      if (previousComment.text !== text) {
        await activityService.createActivity(
          {
            actor: userId,
            action: "COMMENT_UPDATED",
            entityType: "Comment",
            entityId: previousComment._id,
            team: projectDoc.team,
            metadata: {
              task: taskDoc._id,
              changes: {
                text: {
                  oldValue: previousComment.text,
                  newValue: text,
                },
              },
            },
          },
          session
        );
      }

      updatedComment = await Comment.findById(commentId)
        .populate(COMMENT_AUTHOR_POPULATE)
        .session(session);
    });
  } finally {
    await session.endSession();
  }

  return updatedComment;
};

const deleteComment = async (userId, commentId) => {
  const { taskDoc, projectDoc } = await resolveWritableCommentContext(
    userId,
    commentId,
    {
      ownershipMessage: "You can only delete your own comments",
      teamArchivedMessage: "Cannot delete comments in an archived team",
      projectArchivedMessage: "Cannot delete comments in an archived project",
      taskArchivedMessage: "Cannot delete comments on an archived task",
    }
  );

  const session = await mongoose.startSession();
  let deletedComment;

  try {
    await session.withTransaction(async () => {
      await assertActiveParentHierarchy(
        {
          userId,
          taskId: taskDoc._id,
          projectId: projectDoc._id,
          teamId: projectDoc.team,
          teamArchivedMessage: "Cannot delete comments in an archived team",
          projectArchivedMessage: "Cannot delete comments in an archived project",
          taskArchivedMessage: "Cannot delete comments on an archived task",
        },
        session
      );

      deletedComment = await Comment.findOneAndUpdate(
        { _id: commentId, author: userId, deletedAt: null },
        { $set: { deletedAt: new Date() } },
        { returnDocument: "after", session }
      );

      if (!deletedComment) {
        throw new ApiError(404, "Comment not found");
      }

      await activityService.createActivity(
        {
          actor: userId,
          action: "COMMENT_DELETED",
          entityType: "Comment",
          entityId: deletedComment._id,
          team: projectDoc.team,
          metadata: {
            task: taskDoc._id,
          },
        },
        session
      );
    });
  } finally {
    await session.endSession();
  }

  return deletedComment;
};

module.exports = { addComment, getAllComments, updateComment, deleteComment };