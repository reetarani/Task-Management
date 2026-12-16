
const mongoose = require("mongoose");
const Activity = require("../models/Activity");
const TeamMember = require("../models/TeamMember");

// Get activity history for a task
const getTaskActivity = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // Verify that the user is an active team member
    const membership = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active",
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not an active member of this team",
      });
    }

    // Fetch activity history
    const activities = await Activity.find({
      team: teamId,
      task: taskId,
    })
      .populate("actor", "name email")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });
  } catch (error) {
    console.error("Get task activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch task activity",
    });
  }
};

module.exports = {
  getTaskActivity,
};
