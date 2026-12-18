
const express = require("express");

const router = express.Router();

const {
  getUserSettings,
  updateUserSettings
} = require("../controllers/userSettingsController");

const { protect } = require("../middleware/authMiddleware");

// Get logged-in user's settings
router.get("/", protect, getUserSettings);

// Update logged-in user's settings
router.patch("/", protect, updateUserSettings);

module.exports = router;
