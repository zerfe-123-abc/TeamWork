const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema({
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        required: true
    },
    invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    email:{
        type: String,
        required: true
    },
    code: {
        type: String,
        unique: true,
        required: true
    },
    expiresAt: {
        type: Date,
        required: true
    },
    acceptedAt: {
        type: Date,
        default: null
    },
},
{
    timestamps: { createdAt: true, updatedAt: false}
});

const Invitation = mongoose.model("Invitation", invitationSchema);

module.exports = Invitation;