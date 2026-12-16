
const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true,
    },

    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    action: {
      type: String,
      required: true,
      enum: [
        "task_created",
        "task_updated",
        "task_status_changed",
        "task_assigned",
        "task_reassigned",
        "task_deleted",
        "task_restored",
        "task_permanently_deleted",
      ],
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Retrieve a task's activity history, newest first.
activitySchema.index({ task: 1, createdAt: -1 });

// Retrieve team activity, newest first.
activitySchema.index({ team: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", activitySchema);
