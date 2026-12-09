const express = require("express");
const router = express.Router();

const {
  createTeam,
  getMyTeams
} = require("../controllers/teamController");

const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, createTeam);
router.get("/", protect, getMyTeams);

module.exports = router;