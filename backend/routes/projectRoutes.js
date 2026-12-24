
const express = require("express");
const router = express.Router();

const {
  createProject,
  getTeamProjects,
  getProjectById,
} = require("../controllers/projectController");

const { protect } = require("../middleware/authMiddleware");

// Create project
router.post("/:teamId", protect, createProject);

// Get team projects
router.get("/:teamId", protect, getTeamProjects);
router.get("/:teamId/:projectId", protect, getProjectById);

module.exports = router;
