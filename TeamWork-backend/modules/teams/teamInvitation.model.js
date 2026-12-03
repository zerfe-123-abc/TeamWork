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
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    code: {
        type: String,
        unique: true,
        required: true
    },
    status: {
        type: String,
        enum: ['PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED'],
        default: 'PENDING'
    },
    expiresAt: {
        type: Date,
        required: true
    },
    acceptedAt: {
        type: Date,
        default: null
    },
    cancelledAt: {
        type: Date,
        default: null
    }
},
{
    timestamps: { createdAt: true, updatedAt: false }
});

invitationSchema.index({ team: 1, email: 1, status: 1 });

const Invitation = mongoose.model("Invitation", invitationSchema);

module.exports = Invitation;