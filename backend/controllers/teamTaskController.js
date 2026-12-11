
const mongoose = require("mongoose");
const Task = require("../models/Task");
const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");

// ==================================
// Create Team Task
// ==================================
const createTeamTask = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    const {
      title,
      description,
      status,
      priority,
      dueDate,
      assignedTo
    } = req.body;

    // 1. Validate team ID
    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID"
      });
    }

    // 2. Validate title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid task title is required"
      });
    }

    // 3. Validate description
    if (
      description !== undefined &&
      (typeof description !== "string" ||
       description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task description"
      });
    }

    // 4. Validate status
    const allowedStatus = [
      "todo",
      "in-progress",
      "completed"
    ];

    if (
      status !== undefined &&
      !allowedStatus.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status"
      });
    }

    // 5. Validate priority
    const allowedPriority = ["low", "medium", "high"];

    if (
      priority !== undefined &&
      !allowedPriority.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority"
      });
    }

    // 6. Check whether team exists
    const team = await Team.findOne({
      _id: teamId,
      isActive: true
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found"
      });
    }

    // 7. Verify creator is an active team member
    const membership = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active"
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not an active team member"
      });
    }

    // 8. Validate assigned members
    const assignees = assignedTo === undefined
      ? []
      : assignedTo;

    if (
      !Array.isArray(assignees) ||
      assignees.some(
        (id) => !mongoose.isValidObjectId(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid assigned members"
      });
    }

    const uniqueAssignees = [
      ...new Set(assignees.map(String))
    ];

    const activeMembers = await TeamMember.find({
      team: teamId,
      user: { $in: uniqueAssignees },
      status: "active"
    }).select("user");

    if (activeMembers.length !== uniqueAssignees.length) {
      return res.status(400).json({
        success: false,
        message: "All assigned users must be active team members"
      });
    }

    // 9. Validate due date
    let parsedDueDate = null;

    if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
      if (
        typeof dueDate !== "string" ||
        Number.isNaN(Date.parse(dueDate))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date"
        });
      }

      parsedDueDate = new Date(dueDate);
    }

    // 10. Create team task
 // 10. Create team task
const task = await Task.create({
  title: title.trim(),
  description: description?.trim() || "",
  status: status || "todo",
  priority: priority || "medium",
  dueDate: parsedDueDate,
  user: req.user.id,
  team: teamId,
  createdBy: req.user.id,
  assignedTo: uniqueAssignees
});

// 11. Populate assigned member and creator details
const populatedTask = await Task.findById(task._id)
  .populate("createdBy", "username email")
  .populate("assignedTo", "username email");

return res.status(201).json({
  success: true,
  message: "Team task created successfully",
  task: populatedTask
});

  } catch (error) {
    console.error("Create team task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create team task"
    });
  }
};
// Get all tasks belonging to a team
const getTeamTasks = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    // 1. Validate team ID
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // 2. Check whether the team exists and is active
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

    // 3. Verify logged-in user is an active team member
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

    // 4. Fetch non-deleted tasks for this team
    const tasks = await Task.find({
      team: teamId,
      isDeleted: false,
    })
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email")
      .sort({ createdAt: -1 });

    // 5. Send response
    return res.status(200).json({
      success: true,
      count: tasks.length,
      team: {
        id: team._id,
        name: team.name,
      },
      tasks,
    });
  } catch (error) {
    console.error("Get team tasks error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team tasks",
    });
  }
};
// Update a team task
const updateTeamTask = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    const {
      title,
      description,
      status,
      priority,
      dueDate,
      assignedTo,
    } = req.body || {};

    // 1. Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(teamId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // 2. Check active team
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

    // 3. Check active team membership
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

    // 4. Find task belonging to this team
    const task = await Task.findOne({
      _id: taskId,
      team: teamId,
      isDeleted: false,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Team task not found",
      });
    }

    // 5. Validate title
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty",
        });
      }

      task.title = title.trim();
    }

    // 6. Validate description
    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid description",
        });
      }

      task.description = description.trim();
    }

    // 7. Validate status
    if (status !== undefined) {
      if (!["todo", "in-progress", "completed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }

      task.status = status;
    }

    // 8. Validate priority
    if (priority !== undefined) {
      if (!["low", "medium", "high"].includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      task.priority = priority;
    }

    // 9. Validate due date
    if (dueDate !== undefined) {
      if (dueDate === null || dueDate === "") {
        task.dueDate = null;
      } else {
        const parsedDate = new Date(dueDate);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid due date",
          });
        }

        task.dueDate = parsedDate;
      }
    }

    // 10. Validate assigned members
    if (assignedTo !== undefined) {
      if (!Array.isArray(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "assignedTo must be an array",
        });
      }

      const uniqueAssignees = [...new Set(assignedTo)];

      if (
        uniqueAssignees.some(
          (userId) => !mongoose.Types.ObjectId.isValid(userId)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid assigned member ID",
        });
      }

      const activeMembers = await TeamMember.find({
        team: teamId,
        user: { $in: uniqueAssignees },
        status: "active",
      });

      if (activeMembers.length !== uniqueAssignees.length) {
        return res.status(400).json({
          success: false,
          message: "One or more assigned users are not active team members",
        });
      }

      task.assignedTo = uniqueAssignees;
    }

    // 11. Save changes
    await task.save();

    // 12. Return updated task
    const updatedTask = await Task.findById(task._id)
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email");

    return res.status(200).json({
      success: true,
      message: "Team task updated successfully",
      task: updatedTask,
    });

  } catch (error) {
    console.error("Update team task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update team task",
    });
  }
};

// Soft delete a team task
const deleteTeamTask = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    // 1. Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(teamId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // 2. Verify active team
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

    // 3. Verify active membership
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

    // 4. Find task belonging to this team
    const task = await Task.findOne({
      _id: taskId,
      team: teamId,
      isDeleted: false,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Team task not found",
      });
    }

    // 5. Soft delete
    task.isDeleted = true;
    task.deletedAt = new Date();

    await task.save();

    return res.status(200).json({
      success: true,
      message: "Team task moved to trash successfully",
      taskId: task._id,
      isDeleted: task.isDeleted,
      deletedAt: task.deletedAt,
    });

  } catch (error) {
    console.error("Delete team task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete team task",
    });
  }
};

const restoreTeamTask = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    // 1. Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(teamId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // 2. Check active team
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

    // 3. Check active membership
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

    // 4. Find deleted task belonging to this team
    const task = await Task.findOne({
      _id: taskId,
      team: teamId,
      isDeleted: true,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Deleted team task not found",
      });
    }

    // 5. Restore task
    task.isDeleted = false;
    task.deletedAt = null;

    await task.save();

    // 6. Populate task details
    const restoredTask = await Task.findById(task._id)
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email");

    return res.status(200).json({
      success: true,
      message: "Team task restored successfully",
      task: restoredTask,
    });

  } catch (error) {
    console.error("Restore team task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore team task",
    });
  }
};

const getTeamTrash = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    // 1. Validate team ID
    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID",
      });
    }

    // 2. Check active team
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

    // 3. Check active membership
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

    // 4. Get deleted team tasks
    const tasks = await Task.find({
      team: teamId,
      isDeleted: true,
    })
      .populate("createdBy", "username email")
      .populate("assignedTo", "username email")
      .sort({ deletedAt: -1 });

    // 5. Return response
    return res.status(200).json({
      success: true,
      count: tasks.length,
      team: {
        id: team._id,
        name: team.name,
      },
      tasks,
    });

  } catch (error) {
    console.error("Get team trash error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch team trash",
    });
  }
};

const permanentlyDeleteTeamTask = async (req, res) => {
  try {
    const { id: teamId, taskId } = req.params;

    // 1. Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(teamId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID or task ID",
      });
    }

    // 2. Check active team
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

    // 3. Check active membership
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

    // 4. Find only a deleted task belonging to this team
    const task = await Task.findOne({
      _id: taskId,
      team: teamId,
      isDeleted: true,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Deleted team task not found",
      });
    }

    // 5. Permanently remove task
    await Task.deleteOne({
      _id: task._id,
      team: teamId,
      isDeleted: true,
    });

    return res.status(200).json({
      success: true,
      message: "Team task permanently deleted",
      taskId: task._id,
    });

  } catch (error) {
    console.error("Permanent delete team task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to permanently delete team task",
    });
  }
};

module.exports = {
  createTeamTask,
  getTeamTasks,
  updateTeamTask,
  deleteTeamTask,
  restoreTeamTask,
  getTeamTrash,
  permanentlyDeleteTeamTask
};
