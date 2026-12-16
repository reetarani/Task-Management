
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const {
  getTeamDashboard,
} = require("../controllers/dashboardController");

// GET team dashboard summary
router.get("/teams/:id", protect, getTeamDashboard);

module.exports = router;
