const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String
    },
    team: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Team'
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    status: {
        type: String,
        enum: ["PLANNING", "ACTIVE", "COMPLETED"],
        default: "PLANNING"
    },

    dueDate: {
        type: Date,
        required: true
    },
    archivedAt: {
        type: Date,
        default: null
    },

},
    {
        timestamps: true
    });
projectSchema.index({ team: 1 });//create an index on the team field on asending order

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;