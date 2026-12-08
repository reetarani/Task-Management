
const express = require("express");
const router = express.Router();

const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    replaceTask,
    deleteTask,
    searchTasks,
    filterTasks,
    getTrashTasks,
    restoreTask,
    permanentlyDeleteTask
} = require("../controllers/taskController");

const { protect } = require("../middleware/authMiddleware");

// Create task
router.post("/", protect, createTask);

// Get all tasks
router.get("/", protect, getTasks);
// Search tasks
router.get("/search", protect, searchTasks);
// Filter tasks
router.get("/filter", protect, filterTasks);
// Trash routes
router.get("/trash", protect, getTrashTasks);

router.patch("/:id/restore", protect, restoreTask);

router.delete("/:id/permanent", protect, permanentlyDeleteTask);
// Get single task
router.get("/:id", protect, getTaskById);

// Update task
router.patch("/:id", protect, updateTask);

// Replace task
router.put("/:id", protect, replaceTask);
// Delete task
router.delete("/:id", protect, deleteTask);


module.exports = router;
