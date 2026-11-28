const { getDashboardData } = require("./dashboard.service");

const getDashBoard =  async (req, res) => {
    const userId = req.user._id;

    const dashBoardData = await getDashboardData(userId);
    res.status(200).json({
        success: true,
        data:dashBoardData
    })
}
module.exports = { getDashBoard };
