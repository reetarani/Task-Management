
const express = require("express");
const router = express.Router();

const {
  createProject,
  getTeamProjects,
  getProjectById,
  updateProject,
  archiveProject,
  restoreProject,
  getArchivedProjects,
} = require("../controllers/projectController");

const { protect } = require("../middleware/authMiddleware");

// Create project
router.post("/:teamId", protect, createProject);

// Get archived projects - keep before project details
router.get("/:teamId/archived", protect, getArchivedProjects);

// Get team projects
router.get("/:teamId", protect, getTeamProjects);

// Archive project
router.patch("/:teamId/:projectId/archive", protect, archiveProject);

// Restore project
router.patch("/:teamId/:projectId/restore", protect, restoreProject);

// Update project
router.patch("/:teamId/:projectId", protect, updateProject);

// Get project details - keep last
router.get("/:teamId/:projectId", protect, getProjectById);

module.exports = router;
