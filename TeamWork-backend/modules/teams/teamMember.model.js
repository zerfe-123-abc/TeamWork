const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Team",
        required: true
    },
    role: {
        type: String,
        enum: ["OWNER","ADMIN","MEMBER"],
        required: true
    },
    joinedAt: {
        type: Date,
        required: true
    },
    leftAt: {
        type: Date,
        default: null
    }
});

const TeamMember = mongoose.model("TeamMember", teamMemberSchema);

module.exports = TeamMember;