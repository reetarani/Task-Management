
const mongoose = require("mongoose");

const Project = require("../models/Project");
const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");

// ==================================
// Create Project
// ==================================

const createProject = async (req, res) => {
  try {
    const { teamId } = req.params;
    const {
      name,
      description,
      manager,
      members = [],
      startDate,
      dueDate,
    } = req.body;

    // Validate team ID
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // Validate project name
    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Project name must be between 2 and 100 characters",
      });
    }

    // Validate description
    if (
      description !== undefined &&
      (typeof description !== "string" ||
        description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 1000 characters",
      });
    }

    // Validate dates
    const parsedStartDate = startDate ? new Date(startDate) : null;
    const parsedDueDate = dueDate ? new Date(dueDate) : null;

    if (
      (startDate && Number.isNaN(parsedStartDate.getTime())) ||
      (dueDate && Number.isNaN(parsedDueDate.getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project date",
      });
    }

    if (
      parsedStartDate &&
      parsedDueDate &&
      parsedDueDate < parsedStartDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Due date cannot be before start date",
      });
    }

    // Check active team
    const team = await Team.findOne({
      _id: teamId,
      isActive: true,
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Active team not found",
      });
    }

    // Check requester membership and role
    const requester = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active",
    });

    if (!requester || !["owner", "admin"].includes(requester.role)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can create projects",
      });
    }

    // Validate member IDs
    if (!Array.isArray(members)) {
      return res.status(400).json({
        success: false,
        message: "Members must be an array",
      });
    }

    const memberIds = [...new Set(
      members.map((id) => String(id))
    )];

    if (
      memberIds.some((id) => !mongoose.isValidObjectId(id)) ||
      (manager && !mongoose.isValidObjectId(manager))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project member or manager ID",
      });
    }

    // Include owner automatically
    const selectedUserIds = [
      ...new Set([
        String(req.user.id),
        ...memberIds,
        ...(manager ? [String(manager)] : []),
      ]),
    ];

    // Every selected user must be an active member of this team
    const activeMembers = await TeamMember.find({
      team: teamId,
      user: { $in: selectedUserIds },
      status: "active",
    }).select("user");

    if (activeMembers.length !== selectedUserIds.length) {
      return res.status(400).json({
        success: false,
        message: "All project members and manager must be active team members",
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description: description?.trim() || "",
      team: teamId,
      owner: req.user.id,
      manager: manager || null,
      members: selectedUserIds,
      startDate: parsedStartDate,
      dueDate: parsedDueDate,
    });

    const populatedProject = await Project.findById(project._id)
      .populate("team", "name")
      .populate("owner", "name email profilePicture")
      .populate("manager", "name email profilePicture")
      .populate("members", "name email profilePicture");

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project: populatedProject,
    });
  } catch (error) {
    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project",
    });
  }
};

// ==================================
// Get Team Projects
// ==================================

const getTeamProjects = async (req, res) => {
  try {
    const { teamId } = req.params;

    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // Check active team membership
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

    const projects = await Project.find({
      team: teamId,
      isArchived: false,
    })
      .populate("owner", "name email profilePicture")
      .populate("manager", "name email profilePicture")
      .populate("members", "name email profilePicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get team projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve projects",
    });
  }
};

const Task = require("../models/Task");

// ==================================
// Get Project Details
// ==================================

const getProjectById = async (req, res) => {
  try {
    const { teamId, projectId } = req.params;

    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(projectId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team or project ID",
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

    // Find project
    const project = await Project.findOne({
      _id: projectId,
      team: teamId,
      isArchived: false,
    })
      .populate("team", "name")
      .populate("owner", "name email profilePicture")
      .populate("manager", "name email profilePicture")
      .populate("members", "name email profilePicture");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // Get project tasks
    const tasks = await Task.find({
      project: projectId,
      team: teamId,
      isDeleted: false,
    })
      .populate("createdBy", "name email profilePicture")
      .populate("assignedTo", "name email profilePicture")
      .sort({ position: 1, createdAt: -1 });

    // Calculate task statistics
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
      (task) => task.status === "completed"
    ).length;

    const pendingTasks = tasks.filter(
      (task) => task.status !== "completed"
    ).length;

    const completionRate = totalTasks
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      project,
      tasks,
      statistics: {
        totalTasks,
        completedTasks,
        pendingTasks,
        completionRate,
      },
    });
  } catch (error) {
    console.error("Get project details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve project details",
    });
  }
};

module.exports = {
  createProject,
  getTeamProjects,
  getProjectById,
};
