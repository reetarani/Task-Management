
const mongoose = require("mongoose");
const Task = require("../models/Task");
const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { sendEmail } = require("../utils/emailService");
const logActivity = require("../utils/activityLogger");

// ==================================
// Team Membership Permission Helper
// ==================================

const getActiveTeamMembership = async (teamId, userId) => {
  return await TeamMember.findOne({
    team: teamId,
    user: userId,
    status: "active"
  });
};

const isTeamManager = (membership) => {
  return ["owner", "admin"].includes(membership?.role);
};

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
      (typeof description !== "string" || description.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task description"
      });
    }

    // 4. Validate status
    const allowedStatus = ["todo", "in-progress", "completed"];

    if (status !== undefined && !allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status"
      });
    }

    // 5. Validate priority
    const allowedPriority = ["low", "medium", "high"];

    if (priority !== undefined && !allowedPriority.includes(priority)) {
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
    const membership = await getActiveTeamMembership(
      teamId,
      req.user.id
    );

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "You are not an active team member"
      });
    }

    if (!isTeamManager(membership)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can create tasks"
      });
    }

    // 8. Validate assigned members
    const assignees = assignedTo === undefined ? [] : assignedTo;

    if (
      !Array.isArray(assignees) ||
      assignees.some((id) => !mongoose.isValidObjectId(id))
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
    await logActivity({
      team: teamId,
      task: task._id,
      actor: req.user.id,
      action: "task_created",
      details: {
        title: task.title,
      },
    });

    // 11. Create notifications for assigned members
    // Do not notify the person who created the task.
    const recipients = uniqueAssignees.filter(
      (userId) => userId !== String(req.user.id)
    );

    if (recipients.length > 0) {
      try {
        const notificationDocuments = recipients.map((recipientId) => ({
          recipient: recipientId,
          sender: req.user.id,
          team: teamId,
          task: task._id,
          type: "task_assigned",
          title: "New task assigned",
          message: `You have been assigned to "${task.title}" in ${team.name}.`
        }));

        await Notification.insertMany(notificationDocuments);

        console.log(
          `Created ${notificationDocuments.length} task assignment notifications`
        );
      } catch (notificationError) {
        // A notification failure should not undo task creation.
        console.error(
          "Task notification creation failed:",
          notificationError
        );
      }
    }
    // Send email notifications to assigned members
    await sendTaskNotificationEmails(
      recipients.map((recipientId) => ({
        recipient: recipientId,
        title: "New task assigned",
        message: `You have been assigned to "${task.title}" in ${team.name}.`
      })),
      team.name,
      task.title
    );
    // 12. Populate task details
    const populatedTask = await Task.findById(task._id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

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
const sendTaskNotificationEmails = async (
  notificationItems,
  teamName,
  taskTitle
) => {
  try {
    if (!notificationItems.length) return;

    const recipientIds = [
      ...new Set(notificationItems.map((item) => String(item.recipient)))
    ];

    const users = await User.find({
      _id: { $in: recipientIds }
    }).select("name email");

    const userMap = new Map(
      users.map((user) => [String(user._id), user])
    );

    const emailResults = await Promise.allSettled(
      notificationItems.map(async (item) => {
        const user = userMap.get(String(item.recipient));

        if (!user || !user.email) {
          console.log(`No email address found for ${item.recipient}`);
          return;
        }

        await sendEmail({
          to: user.email,
          subject: `TaskFlow: ${item.title}`,
          text: `Hi ${user.name || "there"},

${item.message}

Team: ${teamName}
Task: ${taskTitle}

Regards,
TaskFlow`
        });
      })
    );

    const failedEmails = emailResults.filter(
      (result) => result.status === "rejected"
    );

    if (failedEmails.length > 0) {
      console.error(
        `${failedEmails.length} TaskFlow email(s) failed to send.`
      );
    }
  } catch (error) {
    // Email failure must not interrupt task operations.
    console.error("Task email notification error:", error.message);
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
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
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

    // 4. Find task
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

    // Members can update status only on tasks assigned to them.
    // Owner/Admin can update all task fields.
    if (!isTeamManager(membership)) {
      const submittedFields = Object.keys(req.body || {});
      const hasForbiddenField = submittedFields.some(
        (field) => field !== "status"
      );
      const isAssignedToCurrentUser = task.assignedTo.some(
        (assignedUserId) => String(assignedUserId) === String(req.user.id)
      );

      if (hasForbiddenField || !isAssignedToCurrentUser || status === undefined) {
        return res.status(403).json({
          success: false,
          message: "Members can only change the status of tasks assigned to them.",
        });
      }
    }

    // 5. Capture old values before updating
    // Capture original values before updating
    const previousValues = {
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString()
        : null,
      assignedTo: task.assignedTo.map((id) => String(id))
    };

const previousAssigneeIds = previousValues.assignedTo;
const previousStatus = previousValues.status;

    // 6. Validate title
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Task title cannot be empty",
        });
      }

      task.title = title.trim();
    }

    // 7. Validate description
    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid description",
        });
      }

      task.description = description.trim();
    }

    // 8. Validate status
    if (status !== undefined) {
      if (!["todo", "in-progress", "completed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }

      task.status = status;
    }

    // 9. Validate priority
    if (priority !== undefined) {
      if (!["low", "medium", "high"].includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }

      task.priority = priority;
    }

    // 10. Validate due date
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

    // 11. Validate assigned members
    if (assignedTo !== undefined) {
      if (!Array.isArray(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: "assignedTo must be an array",
        });
      }

      const uniqueAssignees = [
        ...new Set(assignedTo.map(String))
      ];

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

    // 12. Save task
    await task.save();
    // Record task changes in Activity History
      const changes = {};

      if (previousValues.title !== task.title) {
        changes.title = {
          from: previousValues.title,
          to: task.title
        };
      }

      if (previousValues.description !== task.description) {
        changes.description = {
          from: previousValues.description,
          to: task.description
        };
      }

      if (previousValues.status !== task.status) {
        changes.status = {
          from: previousValues.status,
          to: task.status
        };
      }

      if (previousValues.priority !== task.priority) {
        changes.priority = {
          from: previousValues.priority,
          to: task.priority
        };
      }

      const newDueDate = task.dueDate
        ? new Date(task.dueDate).toISOString()
        : null;

      if (previousValues.dueDate !== newDueDate) {
        changes.dueDate = {
          from: previousValues.dueDate,
          to: newDueDate
        };
      }

      const currentAssigneeIds = task.assignedTo.map(
        (id) => String(id)
      );

      if (
        JSON.stringify(previousAssigneeIds.slice().sort()) !==
        JSON.stringify(currentAssigneeIds.slice().sort())
      ) {
        changes.assignedTo = {
          from: previousAssigneeIds,
          to: currentAssigneeIds
        };
      }

      if (Object.keys(changes).length > 0) {
        let action = "task_updated";

        if (changes.status && Object.keys(changes).length === 1) {
          action = "task_status_changed";
        } else if (
          changes.assignedTo &&
          Object.keys(changes).length === 1
        ) {
          action = "task_reassigned";
        }

        await logActivity({
          team: teamId,
          task: task._id,
          actor: req.user.id,
          action,
          details: changes
        });
      }

    const newlyAssigned = currentAssigneeIds.filter(
      (id) => !previousAssigneeIds.includes(id)
    );

    const notifications = [];

    // 14. Notify newly assigned members
    for (const recipientId of newlyAssigned) {
      if (recipientId === String(req.user.id)) continue;

      notifications.push({
        recipient: recipientId,
        sender: req.user.id,
        team: teamId,
        task: task._id,
        type: "task_reassigned",
        title: "Task reassigned",
        message: `You have been assigned to "${task.title}" in ${team.name}.`,
      });
    }

    // 15. Detect status changes
    const statusChanged = previousStatus !== task.status;

    if (statusChanged) {
      const notificationType =
        task.status === "completed"
          ? "task_completed"
          : "task_status_changed";

      const notificationTitle =
        task.status === "completed"
          ? "Task completed"
          : "Task status updated";

      // Notify creator and current assignees
      const recipients = [
        String(task.createdBy),
        ...currentAssigneeIds,
      ];

      const uniqueRecipients = [
        ...new Set(recipients)
      ];

      for (const recipientId of uniqueRecipients) {
        if (recipientId === String(req.user.id)) continue;

        // Avoid duplicate notification if this member
        // was already notified about reassignment.
        const alreadyNotified = notifications.some(
          (item) => String(item.recipient) === recipientId
        );

        if (alreadyNotified) continue;

        notifications.push({
          recipient: recipientId,
          sender: req.user.id,
          team: teamId,
          task: task._id,
          type: notificationType,
          title: notificationTitle,
          message: `The status of "${task.title}" changed to ${task.status}.`,
        });
      }
    }

    // 16. Save notifications
    if (notifications.length > 0) {
      try {
        await Notification.insertMany(notifications);

        console.log(
          `Created ${notifications.length} task update notifications`
        );
      } catch (notificationError) {
        console.error(
          "Task update notification error:",
          notificationError
        );
      }
    }
    // Send email notifications for reassignment and status changes
    await sendTaskNotificationEmails(
      notifications,
      team.name,
      task.title
    );
    // 17. Return updated task
    const updatedTask = await Task.findById(task._id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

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

    if (!isTeamManager(membership)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can perform this action.",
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
    await logActivity({
      team: teamId,
      task: task._id,
      actor: req.user.id,
      action: "task_deleted",
      details: {
        title: task.title,
      },
    });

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

    if (!isTeamManager(membership)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can perform this action.",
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
    await logActivity({
      team: teamId,
      task: task._id,
      actor: req.user.id,
      action: "task_restored",
      details: {
        title: task.title,
      },
    });
    // 6. Populate task details
    const restoredTask = await Task.findById(task._id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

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

    if (!isTeamManager(membership)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can perform this action.",
      });
    }

    // 4. Get deleted team tasks
    const tasks = await Task.find({
      team: teamId,
      isDeleted: true,
    })
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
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

    if (!isTeamManager(membership)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can perform this action.",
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
    await logActivity({
      team: teamId,
      task: task._id,
      actor: req.user.id,
      action: "task_permanently_deleted",
      details: {
        title: task.title,
      },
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
