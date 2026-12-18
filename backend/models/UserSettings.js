
const mongoose = require("mongoose");

const userSettingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    notifications: {
      inApp: {
        type: Boolean,
        default: true
      },
      email: {
        type: Boolean,
        default: false
      },
      taskAssignments: {
        type: Boolean,
        default: true
      },
      taskUpdates: {
        type: Boolean,
        default: true
      },
      teamInvitations: {
        type: Boolean,
        default: true
      }
    },

    appearance: {
      theme: {
        type: String,
        enum: ["system", "light", "dark"],
        default: "system"
      }
    }
  },
  {
    timestamps: true
  }
);

const UserSettings = mongoose.model(
  "UserSettings",
  userSettingsSchema
);

module.exports = UserSettings;
