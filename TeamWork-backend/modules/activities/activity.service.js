const ApiError = require("../../utils/ApiError");
const TeamMember = require("../teams/teamMember.model");
const Activity = require("./activity.model")

const createActivity = async (activityData, session = null) => {
        
    const activity = await Activity.create(
        [activityData],
        session ? { session } : {});
    return activity[0];
}

const getActivities = async (userId, query) => {
    const { page = 1, limit = 10 } = query;
    const member = await TeamMember.find({ user: userId, leftAt: null });
    if (member.length === 0) {
        throw new ApiError(403, "Not allowed")
    }
    const teamIds = member.map(m => m.team);
    const pageNo = Number(page);
    const limitNo = Number(limit);

    const skip = (pageNo - 1) * limitNo;
    const [activities, total] = await Promise.all(
        [
            Activity.find({ team: { $in: teamIds } }).populate('actor', 'name email').populate('team', 'name').sort({ createdAt: -1 }).skip(skip).limit(limitNo),
            Activity.countDocuments({ team: { $in: teamIds } })
        ]
    );
    const totalPages = Math.ceil(total / limitNo);

    return {
        activities,
        pagination: {
            page: pageNo,
            limit: limitNo,
            total,
            totalPages
        }
    }
}

module.exports = { createActivity, getActivities }