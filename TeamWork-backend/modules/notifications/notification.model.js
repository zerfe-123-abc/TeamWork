const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  type: {
    type: String,
    enum: [
      'TASK_ASSIGNED',
      'TASK_COMMENT',
      'TEAM_INVITATION',
      'PROJECT_UPDATED'
    ],
    required: true
  },

  message: {
    type: String,
    required: true
  },

  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },

  readAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;