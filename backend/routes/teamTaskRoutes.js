const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createTeamTask,
  getTeamTasks,
  updateTeamTask,
  deleteTeamTask,
  restoreTeamTask,
  getTeamTrash,
  permanentlyDeleteTeamTask
} = require("../controllers/teamTaskController");

// Create team task
router.post("/:id/tasks", protect, createTeamTask);

// Get team tasks
router.get("/:id/tasks", protect, getTeamTasks);

// Update team task
router.patch("/:id/tasks/:taskId", protect, updateTeamTask);

// Delete team task
router.delete("/:id/tasks/:taskId", protect, deleteTeamTask);

// Restore team task
router.patch("/:id/tasks/:taskId/restore", protect, restoreTeamTask);
// Get team trash
router.get("/:id/tasks/trash", protect, getTeamTrash);

// Permanently delete team task
// Permanently delete team task
router.delete(
  "/:id/tasks/:taskId/permanent",
  protect,
  permanentlyDeleteTeamTask
);

module.exports = router;