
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

const updateProject = async (req, res) => {
  try {
    const { teamId, projectId } = req.params;

    const {
      name,
      description,
      manager,
      members,
      status,
      startDate,
      dueDate,
    } = req.body;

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
        message: "You are not an active team member",
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      team: teamId,
      isArchived: false,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const isTeamAdmin = ["owner", "admin"].includes(membership.role);
    const isProjectManager =
      project.manager &&
      String(project.manager) === String(req.user.id);

    if (!isTeamAdmin && !isProjectManager) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to update this project",
      });
    }

    const updates = {};

    if (name !== undefined) {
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

      updates.name = name.trim();
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          message: "Description cannot exceed 1000 characters",
        });
      }

      updates.description = description.trim();
    }

    if (status !== undefined) {
      if (!["planning", "active", "on-hold", "completed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project status",
        });
      }

      updates.status = status;
    }

    const nextStartDate =
      startDate !== undefined
        ? startDate ? new Date(startDate) : null
        : project.startDate;

    const nextDueDate =
      dueDate !== undefined
        ? dueDate ? new Date(dueDate) : null
        : project.dueDate;

    if (
      (nextStartDate && Number.isNaN(new Date(nextStartDate).getTime())) ||
      (nextDueDate && Number.isNaN(new Date(nextDueDate).getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project date",
      });
    }

    if (nextStartDate && nextDueDate && nextDueDate < nextStartDate) {
      return res.status(400).json({
        success: false,
        message: "Due date cannot be before start date",
      });
    }

    if (startDate !== undefined) {
      updates.startDate = nextStartDate;
    }

    if (dueDate !== undefined) {
      updates.dueDate = nextDueDate;
    }

    // Validate new manager
    if (manager !== undefined) {
      if (manager === null || manager === "") {
        updates.manager = null;
      } else {
        if (!mongoose.isValidObjectId(manager)) {
          return res.status(400).json({
            success: false,
            message: "Invalid manager ID",
          });
        }

        const managerMembership = await TeamMember.findOne({
          team: teamId,
          user: manager,
          status: "active",
        });

        if (!managerMembership) {
          return res.status(400).json({
            success: false,
            message: "Project manager must be an active team member",
          });
        }

        updates.manager = manager;
      }
    }

    // Validate project members
    if (members !== undefined) {
      if (!Array.isArray(members)) {
        return res.status(400).json({
          success: false,
          message: "Members must be an array",
        });
      }

      const uniqueMembers = [
        ...new Set(members.map((id) => String(id))),
      ];

      if (uniqueMembers.some((id) => !mongoose.isValidObjectId(id))) {
        return res.status(400).json({
          success: false,
          message: "Invalid project member ID",
        });
      }

      const selectedIds = [
        ...new Set([
          String(project.owner),
          ...uniqueMembers,
          ...(updates.manager
            ? [String(updates.manager)]
            : project.manager
              ? [String(project.manager)]
              : []),
        ]),
      ];

      const activeMembers = await TeamMember.find({
        team: teamId,
        user: { $in: selectedIds },
        status: "active",
      }).select("user");

      if (activeMembers.length !== selectedIds.length) {
        return res.status(400).json({
          success: false,
          message: "All project members must be active team members",
        });
      }

      updates.members = selectedIds;
    }

    Object.assign(project, updates);
    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate("team", "name")
      .populate("owner", "name email profilePicture")
      .populate("manager", "name email profilePicture")
      .populate("members", "name email profilePicture");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update project",
    });
  }
};

const archiveProject = async (req, res) => {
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

    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can archive projects",
      });
    }

    // Find active project
    const project = await Project.findOne({
      _id: projectId,
      team: teamId,
      isArchived: false,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Active project not found",
      });
    }

    // Archive project
    project.isArchived = true;
    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project archived successfully",
      projectId: project._id,
    });

  } catch (error) {
    console.error("Archive project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to archive project",
    });
  }
};

// ==================================
// Restore Project
// ==================================

const restoreProject = async (req, res) => {
  try {
    const { teamId, projectId } = req.params;

    // Validate IDs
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

    // Only team owners and admins can restore projects
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can restore projects",
      });
    }

    // Find archived project
    const project = await Project.findOne({
      _id: projectId,
      team: teamId,
      isArchived: true,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Archived project not found",
      });
    }

    // Restore project
    project.isArchived = false;
    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project restored successfully",
      projectId: project._id,
    });

  } catch (error) {
    console.error("Restore project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore project",
    });
  }
};

 // ==================================
// Get Archived Projects
// ==================================

const getArchivedProjects = async (req, res) => {
  try {
    const { teamId } = req.params;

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

    // Only owners and admins can view archived projects
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can view archived projects",
      });
    }

    // Find archived projects
    const projects = await Project.find({
      team: teamId,
      isArchived: true,
    })
      .populate("owner", "name email profilePicture")
      .populate("manager", "name email profilePicture")
      .populate("members", "name email profilePicture")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });

  } catch (error) {
    console.error("Get archived projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve archived projects",
    });
  }
};

module.exports = {
  createProject,
  getTeamProjects,
  getProjectById,
  updateProject,
  archiveProject,
  restoreProject,
  getArchivedProjects,
};
