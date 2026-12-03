const  mongoose  = require("mongoose");

const activitySchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    action:{
        type: String,
        required: true
    },
    entityType: {
        type: String,
        enum: ['Task', 'Project', 'Team', 'Comment'],
         required: true
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed
    },

}, {timestamps: { createdAt: true , updatedAt: false}});

activitySchema.index({ team: 1, createdAt: -1, _id: -1 });
activitySchema.index({ team: 1, entityType: 1, entityId: 1, createdAt: -1, _id: -1 });

const Activity = mongoose.model("Activity", activitySchema);

module.exports = Activity;