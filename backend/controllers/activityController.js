
const mongoose = require("mongoose");
const Activity = require("../models/Activity");
const TeamMember = require("../models/TeamMember");
const User = require("../models/User");

// Reusable actor fields for activity responses
const ACTOR_FIELDS = "name email profilePicture";

// Get activity history for a task
const getTaskActivity = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // Verify active team membership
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

    const activities = await Activity.find({
      team: teamId,
      task: taskId,
    })
      .populate("actor", ACTOR_FIELDS)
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

    // Validate pagination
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

    // Build activity filter
    const filter = {
      actor: req.user.id,
      scope: "personal",
    };

    if (action) {
      filter.action = action;
    }

    // Search by task title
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

    const skip = (pageNumber - 1) * limitNumber;

    const [activities, totalActivities] = await Promise.all([
      Activity.find(filter)
        .populate("actor", ACTOR_FIELDS)
        .populate("task", "title")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),

      Activity.countDocuments(filter),
    ]);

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

    // Validate team ID
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // Verify active team membership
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

    // Validate action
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

    // Validate pagination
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

    // Build team activity filter
    const filter = {
      team: teamId,
      scope: "team",
    };

    if (action) {
      filter.action = action;
    }

    // Search by task title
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

    const skip = (pageNumber - 1) * limitNumber;

    const [activities, totalActivities] = await Promise.all([
      Activity.find(filter)
        .populate("actor", ACTOR_FIELDS)
        .populate("task", "title")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),

      Activity.countDocuments(filter),
    ]);

    // Collect previous and new assignee IDs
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

    // Fetch assignee names
    const users = assigneeIds.length
      ? await User.find({
          _id: { $in: assigneeIds },
        }).select("name")
      : [];

    const userNameMap = new Map(
      users.map((user) => [String(user._id), user.name])
    );

    // Enrich activity response with assignee names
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
