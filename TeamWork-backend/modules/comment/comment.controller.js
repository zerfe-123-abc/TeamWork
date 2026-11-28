const {addComment, getAllComments, updateComment, deleteComment} = require("./comment.service");

const createComment = async (req, res) =>{
    const userId = req.user._id;
    const commentData = req.body;

    const comment = await addComment(userId, commentData);

    res.status(201).json({
        success: true,
        data: {comment}
    })
}
const getComments = async (req, res) => {
    const userId = req.user._id;
    const taskId = req.params.taskId;

    const comments = await getAllComments(userId, taskId);

    res.status(200).json({
        success: true,
        data:{comments}
    })
}
const update = async (req, res) =>{
    const userId = req.user._id;
    const commentId = req.params.commentId;
    const text = req.body.text;

    const updatedComment = await updateComment(userId, commentId, text);

    res.status(200).json({
        success: true,
        data: {updatedComment}
    })
}
const removeComment = async (req, res) => {
    const userId = req.user._id;
    const commentId = req.params.commentId;

    await deleteComment(userId, commentId);

    res.status(200).json({
        success: true,
        message: "comment deleted successfully"
    })
}
module.exports ={
    createComment,
    getComments,
    update,
    removeComment
}