
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const {
  getTaskActivity,
} = require("../controllers/activityController");

// Get activity history for a team task
router.get(
  "/teams/:id/tasks/:taskId",
  protect,
  getTaskActivity
);

module.exports = router;
