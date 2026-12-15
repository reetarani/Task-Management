
const express = require("express");
const router = express.Router();

const {
  createTeam,
  getMyTeams,
  inviteTeamMember,
  resendTeamInvitation,
  getTeamMembers,
  updateTeamMemberRole,
  removeTeamMember,
  acceptTeamInvitation,
  getPendingInvitations
} = require("../controllers/teamController");

const { protect } = require("../middleware/authMiddleware");

// Create team
router.post("/", protect, createTeam);

// Get my teams
router.get("/", protect, getMyTeams);

// Get pending invitations
router.get("/invitations/pending", protect, getPendingInvitations);

// Test route
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Team routes are working"
  });
});

// Invite team member
router.post("/:id/members", protect, inviteTeamMember);

// Resend team invitation
router.post(
  "/:id/members/:memberId/resend",
  protect,
  resendTeamInvitation
);
router.patch(
  "/:id/members/:memberId/role",
  protect,
  updateTeamMemberRole
);

router.delete(
  "/:id/members/:memberId",
  protect,
  removeTeamMember
);
// Get team members
router.get("/:id/members", protect, getTeamMembers);

// Accept invitation
router.patch("/:id/members/accept", protect, acceptTeamInvitation);

module.exports = router;
