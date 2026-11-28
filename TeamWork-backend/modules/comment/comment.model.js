const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    task: {
        type: mongoose.Schema.Types.ObjectId,
        ref:'Task',
        required: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    text: {
        type: String,
        trim: true,
        required: true
    },
    deletedAt: {
        type: Date,
        default: null
    }
}, {timestamps : true});

const Comment = mongoose.model("Comment", commentSchema);

module.exports = Comment;