const { getActivities } = require("./activity.service");

const readActivities = async (req, res) => {
    const userId = req.user._id;
    const query = req.query;

    const activities = await getActivities(userId, query);

    res.status(200).json({
        success: true,
        data: activities
    })
}

module.exports = {readActivities}