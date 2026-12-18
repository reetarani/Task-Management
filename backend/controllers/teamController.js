
const mongoose = require("mongoose");

const Team = require("../models/Team");
const TeamMember = require("../models/TeamMember");
const User = require("../models/User");
const { sendEmail } = require("../utils/emailService");
const Notification = require("../models/Notification");
const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
  const sendTeamInvitationEmail = async ({
  invitedUser,
  team,
  inviterUser
}) => {
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    throw new Error("FRONTEND_URL is not configured");
  }

  const invitationUrl =
    `${frontendUrl.replace(/\/$/, "")}/tasks/pending`;

  const inviterName = inviterUser?.name || "A team administrator";

  const safeName = escapeHtml(invitedUser.name);
  const safeInviterName = escapeHtml(inviterName);
  const safeTeamName = escapeHtml(team.name);

  await sendEmail({
    to: invitedUser.email,
    subject: `TaskFlow: Invitation to join ${team.name}`,

    text: `Hi ${invitedUser.name},

${inviterName} has invited you to join ${team.name} on TaskFlow.

Log in to your TaskFlow account to review and accept your invitation:

${invitationUrl}

Regards,
TaskFlow Team`,

    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#293340;">
        <h2 style="color:#2563eb;">You're invited to TaskFlow!</h2>
        <p>Hi ${safeName},</p>
        <p>
          <strong>${safeInviterName}</strong> has invited you to join
          <strong>${safeTeamName}</strong>.
        </p>
        <p>Log in to TaskFlow to review and accept your invitation.</p>
        <a href="${invitationUrl}"
          style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;">
          View Invitation
        </a>
        <p>Regards,<br><strong>TaskFlow Team</strong></p>
      </div>
    `
  });
};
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

    const invitation = await TeamMember.create({
      team: teamId,
      user: invitedUser._id,
      role: "member",
      status: "pending",
      invitedBy: req.user.id
    });

    const inviterUser = await User.findById(req.user.id)
      .select("name email");

    // Create in-app notification for the invited member.
    try {
      await Notification.create({
        recipient: invitedUser._id,
        sender: req.user.id,
        team: team._id,
        type: "team_invited",
        title: "New Team Invitation",
        message: `${inviterUser?.name || "A team administrator"} invited you to join the team "${team.name}". Please review and accept your invitation.`
      });
    } catch (notificationError) {
      // Notification failure should not prevent the invitation email.
    }

    let emailSent = false;

    try {
      await sendTeamInvitationEmail({
        invitedUser,
        team,
        inviterUser
      });

      emailSent = true;
    } catch (emailError) {
      // The invitation remains pending even if email delivery fails.
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Team invitation created and email sent successfully"
        : "Team invitation created, but email could not be sent",
      emailSent,
      invitation
    });

  } catch (error) {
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
// Resend Team Invitation
// ==================================

const resendTeamInvitation = async (req, res) => {
  try {
    const { id: teamId, memberId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(memberId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team or member ID"
      });
    }

    // Check whether team exists and is active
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

    // Verify requester is an active owner or admin
    const requester = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      status: "active",
      role: { $in: ["owner", "admin"] }
    });

    if (!requester) {
      return res.status(403).json({
        success: false,
        message: "Only owners and admins can resend invitations"
      });
    }

    // Find pending invitation
    const invitation = await TeamMember.findOne({
      _id: memberId,
      team: teamId,
      status: "pending"
    });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Pending invitation not found"
      });
    }

    // Find invited user
    const invitedUser = await User.findById(invitation.user)
      .select("name email");

    if (!invitedUser) {
      return res.status(404).json({
        success: false,
        message: "Invited user not found"
      });
    }

    // Find current inviter
    const inviterUser = await User.findById(req.user.id)
      .select("name email");

    if (!inviterUser) {
      return res.status(404).json({
        success: false,
        message: "Inviter account not found"
      });
    }

    // Send invitation email first
    try {
      await sendTeamInvitationEmail({
        invitedUser,
        team,
        inviterUser
      });

      // Renew invitation expiry after successful email submission
      invitation.expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      );

      invitation.invitedBy = req.user.id;

      await invitation.save();

    } catch (emailError) {
      console.error(
        "Resend invitation email failed:",
        emailError.message
      );

      return res.status(500).json({
        success: false,
        emailSent: false,
        message: "Could not resend invitation email"
      });
    }

    // Success response
    return res.status(200).json({
      success: true,
      message: "Invitation resent successfully",
      emailSent: true,
      expiresAt: invitation.expiresAt
    });

  } catch (error) {
    console.error("Resend invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to resend invitation"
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
// Update Team Member Role
// ==================================
const updateTeamMemberRole = async (req, res) => {
  try {
    const { id: teamId, memberId } = req.params;
    const { role } = req.body;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(memberId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team or member ID"
      });
    }

    // Validate requested role
    if (!["admin", "member"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be admin or member"
      });
    }

    // Check active team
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

    // Only the active team owner can change roles
    const ownerMembership = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      role: "owner",
      status: "active"
    });

    if (!ownerMembership) {
      return res.status(403).json({
        success: false,
        message: "Only the team owner can change member roles"
      });
    }

    // Find target active member
    const member = await TeamMember.findOne({
      _id: memberId,
      team: teamId,
      status: "active"
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Active team member not found"
      });
    }

    // Protect team owner
    if (member.role === "owner") {
      return res.status(403).json({
        success: false,
        message: "Team owner's role cannot be changed"
      });
    }

    // Prevent unnecessary updates
    if (member.role === role) {
      return res.status(400).json({
        success: false,
        message: `Member already has the ${role} role`
      });
    }

    member.role = role;
    await member.save();

    return res.status(200).json({
      success: true,
      message: `Member role updated to ${role} successfully`,
      member
    });

  } catch (error) {
    console.error("Update team member role error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update team member role"
    });
  }
};

// ==================================
// Remove Team Member
// ==================================
const removeTeamMember = async (req, res) => {
  try {
    const { id: teamId, memberId } = req.params;

    // Validate IDs
    if (
      !mongoose.isValidObjectId(teamId) ||
      !mongoose.isValidObjectId(memberId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid team or member ID"
      });
    }

    // Check active team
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

    // Only the active team owner can remove members
    const ownerMembership = await TeamMember.findOne({
      team: teamId,
      user: req.user.id,
      role: "owner",
      status: "active"
    });

    if (!ownerMembership) {
      return res.status(403).json({
        success: false,
        message: "Only the team owner can remove members"
      });
    }

    // Find the target active membership
    const member = await TeamMember.findOne({
      _id: memberId,
      team: teamId,
      status: "active"
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Active team member not found"
      });
    }

    // Never allow removal of the owner
    if (member.role === "owner") {
      return res.status(403).json({
        success: false,
        message: "The team owner cannot be removed"
      });
    }

    await TeamMember.deleteOne({
      _id: member._id,
      team: teamId
    });

    return res.status(200).json({
      success: true,
      message: "Team member removed successfully"
    });

  } catch (error) {
    console.error("Remove team member error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove team member"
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

    const now = new Date();

    const invitation = await TeamMember.findOneAndUpdate(
      {
        team: teamId,
        user: req.user.id,
        status: "pending",
        $or: [
          { expiresAt: { $gt: now } },
          {
            expiresAt: { $exists: false },
            createdAt: {
              $gt: new Date(
                Date.now() - 7 * 24 * 60 * 60 * 1000
              )
            }
          }
        ]
      },
      {
        $set: {
          status: "active",
          joinedAt: now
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
        message: "Pending invitation not found or expired"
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

 // ==================================
// Get Pending Invitations
// ==================================
const getPendingInvitations = async (req, res) => {
  try {
    const now = new Date();

    const invitations = await TeamMember.find({
      user: req.user.id,
      status: "pending",
      $or: [
        { expiresAt: { $gt: now } },
        {
          expiresAt: { $exists: false },
          createdAt: {
            $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      ]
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
  resendTeamInvitation,
  getTeamMembers,
  updateTeamMemberRole,
  removeTeamMember,
  acceptTeamInvitation,
  getPendingInvitations
};