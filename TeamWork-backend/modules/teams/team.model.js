const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
        required: true
    },
    owner:{
        type: mongoose.Schema.Types.ObjectId,
        ref:'User',
        required: true
    },
    archivedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

teamSchema.index({ owner: 1, name: 1 }, { unique: true });

const Team = mongoose.model("Team", teamSchema);

module.exports = Team;