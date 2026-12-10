
const express = require("express");
const router = express.Router();

const {
  createTeam,
  getMyTeams,
  inviteTeamMember,
  getTeamMembers,
  acceptTeamInvitation,
  getPendingInvitations
} = require("../controllers/teamController");

const { protect } = require("../middleware/authMiddleware");

// Create team
router.post("/", protect, createTeam);

// Get my teams
router.get("/", protect, getMyTeams);

// Invite team member
router.post("/:id/members", protect, inviteTeamMember);

// Get team members
router.get("/:id/members", protect, getTeamMembers);

router.get(
  "/invitations/pending",
  protect,
  getPendingInvitations
);

router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Team routes are working"
  });
});

// Accept invitation
router.patch("/:id/members/accept", protect, acceptTeamInvitation);

module.exports = router;
