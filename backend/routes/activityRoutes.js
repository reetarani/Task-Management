
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getTaskActivity,
  getPersonalActivity,
  getTeamActivity,
} = require("../controllers/activityController");

// Personal activity history
router.get("/personal", protect, getPersonalActivity);

// Team-wide activity history
router.get("/teams/:id", protect, getTeamActivity);

// Individual task activity history
router.get("/teams/:id/tasks/:taskId", protect, getTaskActivity);

module.exports = router;
