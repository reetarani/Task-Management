
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getTeamDashboard,
  getDashboardOverview,
} = require("../controllers/dashboardController");

// Combined personal + assigned team task dashboard
router.get("/overview", protect, getDashboardOverview);

// Existing team dashboard — keep unchanged
router.get("/teams/:id", protect, getTeamDashboard);

module.exports = router;
