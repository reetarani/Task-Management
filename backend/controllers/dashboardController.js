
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

// Get combined personal + assigned team tasks for the logged-in user
const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Find all active team memberships for this user
    const memberships = await TeamMember.find({
      user: userId,
      status: "active",
    })
      .select("team")
      .lean();

    const membershipTeamIds = memberships.map(
      (membership) => membership.team
    );

    // 2. Keep only teams that are currently active
    const activeTeams = membershipTeamIds.length
      ? await Team.find({
          _id: { $in: membershipTeamIds },
          isActive: true,
        })
          .select("_id name")
          .lean()
      : [];

    const activeTeamIds = activeTeams.map((team) => team._id);

    // 3. Fetch personal tasks and team tasks assigned to this user
    const [personalTasks, teamTasks] = await Promise.all([
      Task.find({
        user: userId,
        team: null,
        isDeleted: false,
      })
        .populate("createdBy", "name email")
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .lean(),

      activeTeamIds.length
        ? Task.find({
            team: { $in: activeTeamIds },
            assignedTo: userId,
            isDeleted: false,
          })
            .populate("createdBy", "name email")
            .populate("assignedTo", "name email")
            .populate("team", "name")
            .sort({ createdAt: -1 })
            .lean()
        : [],
    ]);

    // 4. Combine and deduplicate tasks by MongoDB ID
    const taskMap = new Map();

    personalTasks.forEach((task) => {
      taskMap.set(String(task._id), {
        ...task,
        taskType: "personal",
      });
    });

    teamTasks.forEach((task) => {
      taskMap.set(String(task._id), {
        ...task,
        taskType: "team",
      });
    });

    const tasks = Array.from(taskMap.values());

    // 5. Calculate task summary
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

    const completionRate =
      totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

    // 6. Calculate priority breakdown
    const priorityBreakdown = {
      high: tasks.filter((task) => task.priority === "high").length,
      medium: tasks.filter((task) => task.priority === "medium").length,
      low: tasks.filter((task) => task.priority === "low").length,
    };

    // 7. Identify today's and upcoming tasks
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);

    const todayTasks = tasks.filter(
      (task) =>
        task.dueDate &&
        new Date(task.dueDate) >= startOfToday &&
        new Date(task.dueDate) <= endOfToday &&
        task.status !== "completed"
    );

    const upcomingTasks = tasks.filter(
      (task) =>
        task.dueDate &&
        new Date(task.dueDate) > endOfToday &&
        task.status !== "completed"
    );

    // 8. Return dashboard overview
    return res.status(200).json({
      success: true,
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
      taskCounts: {
        personal: personalTasks.length,
        team: teamTasks.length,
      },
      todayTasks,
      upcomingTasks,
      tasks,
    });
  } catch (error) {
    console.error("Get dashboard overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard overview",
    });
  }
};

module.exports = {
  getTeamDashboard,
  getDashboardOverview,
};
