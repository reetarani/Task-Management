
const mongoose = require("mongoose");
const Activity = require("../models/Activity");
const TeamMember = require("../models/TeamMember");
const User = require("../models/User");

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
// Get personal activity history

const getPersonalActivity = async (req, res) => {
  try {
    const {
      action,
      search,
      page = 1,
      limit = 10,
    } = req.query;

    // 1. Validate action filter
    const allowedActions = [
      "task_created",
      "task_updated",
      "task_status_changed",
      "task_assigned",
      "task_reassigned",
      "task_deleted",
      "task_restored",
      "task_permanently_deleted",
    ];

    if (action && !allowedActions.includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity action",
      });
    }

    // 2. Validate pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      !Number.isInteger(limitNumber) ||
      pageNumber < 1 ||
      limitNumber < 1 ||
      limitNumber > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    // 3. Build activity filter
    const filter = {
      actor: req.user.id,
      scope: "personal",
    };

    if (action) {
      filter.action = action;
    }

    // 4. Search by task title
    if (search !== undefined) {
      if (typeof search !== "string" || !search.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid search keyword",
        });
      }

      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter["details.title"] = {
        $regex: safeSearch,
        $options: "i",
      };
    }

    // 5. Pagination
    const skip = (pageNumber - 1) * limitNumber;

    // 6. Fetch activities and total count
    const [activities, totalActivities] = await Promise.all([
      Activity.find(filter)
        .populate("actor", "name email")
        .populate("task", "title")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),

      Activity.countDocuments(filter),
    ]);

    // 7. Return response
    return res.status(200).json({
      success: true,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalActivities / limitNumber),
      totalActivities,
      activitiesPerPage: limitNumber,
      count: activities.length,
      activities,
    });

  } catch (error) {
    console.error("Get personal activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch personal activity",
    });
  }
};

// Get activity history for an entire team
const getTeamActivity = async (req, res) => {
  try {
    const { id: teamId } = req.params;
    const {
      action,
      search,
      page = 1,
      limit = 10,
    } = req.query;

    // 1. Validate team ID
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // 2. Verify active team membership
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

    // 3. Validate action
    const allowedActions = [
      "task_created",
      "task_updated",
      "task_status_changed",
      "task_assigned",
      "task_reassigned",
      "task_deleted",
      "task_restored",
      "task_permanently_deleted",
    ];

    if (action && !allowedActions.includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity action",
      });
    }

    // 4. Validate pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      !Number.isInteger(limitNumber) ||
      pageNumber < 1 ||
      limitNumber < 1 ||
      limitNumber > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    // 5. Build team activity filter
    const filter = {
      team: teamId,
      scope: "team",
    };

    if (action) {
      filter.action = action;
    }

    // 6. Search by task title
    if (search !== undefined) {
      if (typeof search !== "string" || !search.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid search keyword",
        });
      }

      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter["details.title"] = {
        $regex: safeSearch,
        $options: "i",
      };
    }

    // 7. Pagination
    const skip = (pageNumber - 1) * limitNumber;

    // 8. Fetch activities and count
    const [activities, totalActivities] = await Promise.all([
      Activity.find(filter)
        .populate("actor", "name email")
        .populate("task", "title")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),

      Activity.countDocuments(filter),
    ]);
    // 9. Collect previous and new assignee IDs
    const assigneeIds = [
      ...new Set(
        activities.flatMap((activity) => {
          const assignedTo = activity.details?.assignedTo;

          return [
            ...(assignedTo?.from || []),
            ...(assignedTo?.to || []),
          ].map((id) => String(id));
        })
      ),
    ];

    // 10. Fetch assignee names
    const users = assigneeIds.length
      ? await User.find({
          _id: { $in: assigneeIds },
        }).select("name")
      : [];

    // Create ID-to-name lookup
    const userNameMap = new Map(
      users.map((user) => [String(user._id), user.name])
    );

    // 11. Add assignee names to activity response
    const enrichedActivities = activities.map((activity) => {
      const activityData = activity.toObject();
      const assignedTo = activityData.details?.assignedTo;

      if (assignedTo) {
        activityData.assigneeNames = {
          from: (assignedTo.from || []).map(
            (id) => userNameMap.get(String(id)) || "Unknown user"
          ),
          to: (assignedTo.to || []).map(
            (id) => userNameMap.get(String(id)) || "Unknown user"
          ),
        };
      }

      return activityData;
    });

    // 12. Return response
    return res.status(200).json({
      success: true,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalActivities / limitNumber),
      totalActivities,
      activitiesPerPage: limitNumber,
      count: activities.length,
      activities: enrichedActivities,
    });

  } catch (error) {
    console.error("Get team activity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team activity",
    });
  }
};


module.exports = {
  getTaskActivity,
  getPersonalActivity,
  getTeamActivity,
};
