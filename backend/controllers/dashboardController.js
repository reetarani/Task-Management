
const mongoose = require("mongoose");
const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");
const Task = require("../models/Task");

// Get team dashboard summary
const getTeamDashboard = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    // 1. Validate team ID
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // 2. Check whether team exists and is active
    const team = await Team.findOne({
      _id: teamId,
      isActive: true,
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found",
      });
    }

    // 3. Verify active team membership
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

    // 4. Fetch active team tasks
    const tasks = await Task.find({
      team: teamId,
      isDeleted: false,
    })
      .select("status priority dueDate assignedTo")
      .lean();

    // 5. Calculate summary counts
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const todoTasks = tasks.filter(
      (task) => task.status === "todo"
    ).length;

    const inProgressTasks = tasks.filter(
      (task) => task.status === "in-progress"
    ).length;

    const pendingTasks = todoTasks + inProgressTasks;

    const now = new Date();

    const overdueTasks = tasks.filter(
      (task) =>
        task.dueDate &&
        new Date(task.dueDate) < now &&
        task.status !== "completed"
    ).length;

    // 6. Calculate completion percentage
    const completionRate =
      totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    // 7. Priority breakdown
    const priorityBreakdown = {
        high: tasks.filter((task) => task.priority === "high").length,
        medium: tasks.filter((task) => task.priority === "medium").length,
        low: tasks.filter((task) => task.priority === "low").length,
      };
      // 8. Fetch active team members
      const teamMembers = await TeamMember.find({
        team: teamId,
        status: "active",
      })
      .populate("user", "name email")
      .lean();
      // 9. Calculate individual member performance
    const teamPerformance = teamMembers
      .filter((member) => member.user)
      .map((member) => {
        const memberTasks = tasks.filter((task) =>
          (task.assignedTo || []).some(
            (userId) => String(userId) === String(member.user._id)
          )
        );

        const assignedTasks = memberTasks.length;

        const completed = memberTasks.filter(
          (task) => task.status === "completed"
        ).length;

        const pending = assignedTasks - completed;

        const completionRate =
          assignedTasks === 0
            ? 0
            : Math.round((completed / assignedTasks) * 100);

        return {
          userId: member.user._id,
          name: member.user.name,
          email: member.user.email,
          assignedTasks,
          completedTasks: completed,
          pendingTasks: pending,
          completionRate,
        };
      });
    // 10. Return dashboard data
    return res.status(200).json({
      success: true,
      team: {
        id: team._id,
        name: team.name,
      },
      summary: {
        totalTasks,
        completedTasks,
        pendingTasks,
        todoTasks,
        inProgressTasks,
        overdueTasks,
        completionRate,
      },
      priorityBreakdown,
      teamPerformance,
    });
  } catch (error) {
    console.error("Get team dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team dashboard",
    });
  }
};

module.exports = {
  getTeamDashboard,
};
