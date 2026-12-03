const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    status:{
        type: String,
        enum: ["TODO", "IN_PROGRESS", "COMPLETED"],
        default: "TODO"
    },
    priority: {
        type: String,
        enum: ["LOW", "MEDIUM", "HIGH"],
        default: "MEDIUM"
    },
    dueDate: {
        type: Date,
        required: true
    },
    archivedAt: {
        type: Date,
        default: null
    },
}, {
    timestamps: true
});

taskSchema.index({ project: 1, archivedAt: 1 });
taskSchema.index({ assignedTo: 1, archivedAt: 1 });

const Task = mongoose.model("Task", taskSchema);

module.exports = Task;