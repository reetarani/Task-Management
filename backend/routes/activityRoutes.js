
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const {
  getTaskActivity,
  getPersonalActivity,
} = require("../controllers/activityController");

// Get activity history for a team task
// Get personal activity history
router.get(
  "/personal",
  protect,
  getPersonalActivity
);

module.exports = router;
