
const mongoose = require("mongoose");

const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");
const User = require("../models/User");
// ==================================
// Create Team
// ==================================
const createTeam = async (req, res) => {
  let team;

  try {
    const { name, description } = req.body;

    // Validate team name
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Team name must be between 2 and 100 characters"
      });
    }

    // Validate description
    if (
      description !== undefined &&
      (
        typeof description !== "string" ||
        description.length > 500
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Description cannot exceed 500 characters"
      });
    }

    const userId = req.user.id;

    // Create team
    team = await Team.create({
      name: name.trim(),
      description: description?.trim() || "",
      owner: userId,
      createdBy: userId
    });

    // Automatically register creator as owner
    await TeamMember.create({
      team: team._id,
      user: userId,
      role: "owner",
      status: "active",
      invitedBy: userId,
      joinedAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: "Team created successfully",
      team
    });

  } catch (error) {
    console.error("Create team error:", error);

    // Remove team if owner membership creation fails
    if (team) {
      await Team.deleteOne({ _id: team._id }).catch(
        (cleanupError) => {
          console.error("Team cleanup error:", cleanupError);
        }
      );
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create team"
    });
  }
};

// ==================================
// Get My Teams
// ==================================
const getMyTeams = async (req, res) => {
  try {
    const memberships = await TeamMember.find({
      user: req.user.id,
      status: "active"
    })
      .populate({
        path: "team",
        match: { isActive: true }
      })
      .sort({ createdAt: -1 });

    const teams = memberships
      .filter((membership) => membership.team)
      .map((membership) => ({
        ...membership.team.toObject(),
        membershipRole: membership.role
      }));

    return res.status(200).json({
      success: true,
      count: teams.length,
      teams
    });

  } catch (error) {
    console.error("Get my teams error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve teams"
    });
  }
};

// ==================================
// Invite Team Member
// ==================================
const inviteTeamMember = async (req, res) => {
  try {
    const { email } = req.body;
    const { id: teamId } = req.params;

    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID"
      });
    }

    if (
      typeof email !== "string" ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email address is required"
      });
    }

    // Check whether team exists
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

    // Check inviter's team membership
    const inviter = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active"
    });

    if (!inviter || !["owner", "admin"].includes(inviter.role)) {
      return res.status(403).json({
        success: false,
        message: "Only team owners and admins can invite members"
      });
    }

    // Find registered user by email
    const invitedUser = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!invitedUser) {
      return res.status(404).json({
        success: false,
        message: "No registered user found with this email"
      });
    }

    if (invitedUser._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot invite yourself"
      });
    }

    // Prevent duplicate invitations
    const existingMembership = await TeamMember.findOne({
      team: teamId,
      user: invitedUser._id
    });

    if (existingMembership) {
      return res.status(409).json({
        success: false,
        message:
          existingMembership.status === "active"
            ? "User is already a team member"
            : "Invitation is already pending"
      });
    }

    // Create pending membership
    const invitation = await TeamMember.create({
      team: teamId,
      user: invitedUser._id,
      role: "member",
      status: "pending",
      invitedBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Team invitation created successfully",
      invitation
    });

  } catch (error) {
    console.error("Invite member error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Invitation already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to invite team member"
    });
  }
};


// ==================================
// Get Team Members
// ==================================
const getTeamMembers = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID"
      });
    }

    // Verify active membership
    const requester = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active"
    });

    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this team"
      });
    }

    const filter = {
      team: teamId
    };

    // Ordinary members see active members only.
    // Owners and admins can also see pending invitations.
    if (!["owner", "admin"].includes(requester.role)) {
      filter.status = "active";
    }

    const members = await TeamMember.find(filter)
      .populate("user", "name email")
      .populate("invitedBy", "name email")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: members.length,
      members
    });

  } catch (error) {
    console.error("Get team members error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve team members"
    });
  }
};


// ==================================
// Accept Team Invitation
// ==================================
const acceptTeamInvitation = async (req, res) => {
  try {
    const { id: teamId } = req.params;

    if (!mongoose.isValidObjectId(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID"
      });
    }

    const invitation = await TeamMember.findOneAndUpdate(
      {
        team: teamId,
        user: req.user.id,
        status: "pending"
      },
      {
        $set: {
          status: "active",
          joinedAt: new Date()
        }
      },
      {
        new: true,
        runValidators: true
      }
    )
      .populate("team", "name description")
      .populate("user", "name email");

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Pending invitation not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Team invitation accepted successfully",
      invitation
    });

  } catch (error) {
    console.error("Accept invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept invitation"
    });
  }
};

const getPendingInvitations = async (req, res) => {
  try {
    const invitations = await TeamMember.find({
      user: req.user.id,
      status: "pending"
    })
      .populate("team", "name description")
      .populate("invitedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      invitations
    });

  } catch (error) {
    console.error("Get pending invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve pending invitations"
    });
  }
};

module.exports = {
  createTeam,
  getMyTeams,
  inviteTeamMember,
  getTeamMembers,
  acceptTeamInvitation,
  getPendingInvitations
};
