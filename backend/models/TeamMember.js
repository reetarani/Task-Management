
const mongoose = require("mongoose");

const teamMemberSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "member"
    },

    status: {
      type: String,
      enum: ["pending", "active"],
      default: "pending"
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
    joinedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// A user can have only one membership per team.
teamMemberSchema.index(
  { team: 1, user: 1 },
  { unique: true }
);

// Useful for retrieving team members.
teamMemberSchema.index({ user: 1, status: 1 });
teamMemberSchema.index({ status: 1, expiresAt: 1 });

module.exports = mongoose.model(
  "TeamMember",
  teamMemberSchema
);
