
const express = require("express");
const router = express.Router();

const {
  createProject,
  getTeamProjects,
  getProjectById,
  updateProject,
} = require("../controllers/projectController");

const { protect } = require("../middleware/authMiddleware");

// Create project
router.post("/:teamId", protect, createProject);

// Get team projects
router.get("/:teamId", protect, getTeamProjects);
router.get("/:teamId/:projectId", protect, getProjectById);
router.patch("/:teamId/:projectId", protect, updateProject);

module.exports = router;
