
const mongoose = require("mongoose");
const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");
const Task = require("../models/Task");

// Get team dashboard summary
const getTeamDashboard = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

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

    const tasks = await Task.find({
      team: teamId,
      isDeleted: false,
    })
      .select("status priority dueDate assignedTo")
      .lean();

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

    const priorityBreakdown = {
      high: tasks.filter((task) => task.priority === "high").length,
      medium: tasks.filter((task) => task.priority === "medium").length,
      low: tasks.filter((task) => task.priority === "low").length,
    };

    // Include profilePicture in populated team member data
    const teamMembers = await TeamMember.find({
      team: teamId,
      status: "active",
    })
      .populate("user", "name email profilePicture")
      .lean();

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

        const memberCompletionRate =
          assignedTasks === 0
            ? 0
            : Math.round((completed / assignedTasks) * 100);

        return {
          userId: member.user._id,
          name: member.user.name,
          email: member.user.email,
          profilePicture: member.user.profilePicture || "",
          assignedTasks,
          completedTasks: completed,
          pendingTasks: pending,
          completionRate: memberCompletionRate,
        };
      });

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

// Get combined personal + assigned team tasks
const getDashboardOverview = async (req, res) => {
  try {
    const userId = req.user.id;

    const memberships = await TeamMember.find({
      user: userId,
      status: "active",
    })
      .select("team")
      .lean();

    const membershipTeamIds = memberships.map(
      (membership) => membership.team
    );

    const activeTeams = membershipTeamIds.length
      ? await Team.find({
          _id: { $in: membershipTeamIds },
          isActive: true,
        })
          .select("_id name")
          .lean()
      : [];

    const activeTeamIds = activeTeams.map((team) => team._id);

    const [personalTasks, teamTasks] = await Promise.all([
      Task.find({
        user: userId,
        team: null,
        isDeleted: false,
      })
        .populate("createdBy", "name email profilePicture")
        .populate("assignedTo", "name email profilePicture")
        .sort({ createdAt: -1 })
        .lean(),

      activeTeamIds.length
        ? Task.find({
            team: { $in: activeTeamIds },
            assignedTo: userId,
            isDeleted: false,
          })
            .populate("createdBy", "name email profilePicture")
            .populate("assignedTo", "name email profilePicture")
            .populate("team", "name")
            .sort({ createdAt: -1 })
            .lean()
        : [],
    ]);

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

    const priorityBreakdown = {
      high: tasks.filter((task) => task.priority === "high").length,
      medium: tasks.filter((task) => task.priority === "medium").length,
      low: tasks.filter((task) => task.priority === "low").length,
    };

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
