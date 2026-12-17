
const Task = require("../models/Task");
const logActivity = require("../utils/activityLogger");

// ==================================
// Create Task
// ==================================
const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            status,
            priority,
            dueDate,
            position
        } = req.body;

        // 1. Validate title
        if (
            typeof title !== "string" ||
            !title.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Task title is required"
            });
        }

        // 2. Validate title length
        if (title.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Title cannot exceed 100 characters"
            });
        }

        // 3. Validate description
        if (
            description !== undefined &&
            (typeof description !== "string" ||
             description.length > 1000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Description cannot exceed 1000 characters"
            });
        }

        // 4. Validate status
        const allowedStatus = [
            "todo",
            "in-progress",
            "completed"
        ];

        if (
            status !== undefined &&
            !allowedStatus.includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        // 5. Validate priority
        const allowedPriority = [
            "low",
            "medium",
            "high"
        ];

        if (
            priority !== undefined &&
            !allowedPriority.includes(priority)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task priority"
            });
        }

        // 6. Validate due date
        let parsedDueDate = null;

        if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
            if (
                typeof dueDate !== "string" ||
                !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(dueDate) ||
                Number.isNaN(Date.parse(dueDate))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid due date"
                });
            }

            parsedDueDate = new Date(dueDate);
        }

        // 7. Create task
        const task = await Task.create({
            title: title.trim(),
            description: description?.trim() || "",
            status,
            priority,
            dueDate: parsedDueDate,
            user: req.user.id
        });
        // 8. Log task creation activity
        await logActivity({
            task: task._id,
            actor: req.user.id,
            action: "task_created",
            scope: "personal",
            details: {
                title: task.title,
            },
        });
        // 9. Return response
        return res.status(201).json({
            success: true,
            message: "Task created successfully",
            task
        });

    } catch (error) {
        console.error("Create task error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// Get all tasks of logged-in user


const getTasks = async (req, res) => {
  try {
    const {
      search,
      status,
      priority,
      sortBy = "createdAt",
      order = "desc",
      page = 1,
      limit = 5
    } = req.query;

    // 1. Validate status and priority
    const allowedStatus = ["todo", "in-progress", "completed"];
    const allowedPriority = ["low", "medium", "high"];

    if (status && !allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task status"
      });
    }

    if (priority && !allowedPriority.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority"
      });
    }

    // 2. Validate search
    if (
      search !== undefined &&
      (typeof search !== "string" || !search.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid search keyword"
      });
    }

    // 3. Validate sorting
    const allowedSortFields = [
      "createdAt",
      "title",
      "priority",
      "status",
      "dueDate"
    ];

    if (!allowedSortFields.includes(sortBy)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting field"
      });
    }

    if (!["asc", "desc"].includes(order)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting order"
      });
    }

    // 4. Validate pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      !Number.isInteger(limitNumber) ||
      pageNumber < 1 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit"
      });
    }

    // 5. Build MongoDB filter
    const filter = {
    user: req.user.id,
    isDeleted: false
    };

    if (search) {
      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.title = {
        $regex: safeSearch,
        $options: "i"
      };
    }

    if (status) {
      filter.status = status;
    }

    if (priority) {
      filter.priority = priority;
    }

    // 6. Sorting and pagination
    const skip = (pageNumber - 1) * limitNumber;
    const sortOrder = order === "asc" ? 1 : -1;

    // 7. Fetch tasks and count matching records
    const [tasks, totalTasks] = await Promise.all([
      Task.find(filter)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber),

      Task.countDocuments(filter)
    ]);

    // 8. Send response
    return res.status(200).json({
      success: true,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalTasks / limitNumber),
      totalTasks,
      tasksPerPage: limitNumber,
      count: tasks.length,
      tasks
    });

  } catch (error) {
    console.error("Get tasks error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};



// Get single task
const getTaskById = async (req, res) => {
    try {
        const task = await Task.findOne({
        _id: req.params.id,
        user: req.user.id,
        isDeleted: false
        });

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        return res.status(200).json({
            success: true,
            task
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// Update task

// ==================================
// Update Task (PATCH)
// ==================================
const updateTask = async (req, res) => {
    try {
        const {
            title,
            description,
            status,
            priority,
            dueDate,
            position
        } = req.body;

        // 1. Check whether at least one valid field is provided
        const allowedFields = [
            "title",
            "description",
            "status",
            "priority",
            "dueDate",
            "position"
        ];

        const providedFields = Object.keys(req.body);

        if (
            providedFields.length === 0 ||
            providedFields.some(field => !allowedFields.includes(field))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or missing update fields"
            });
        }

        // 2. Validate title
        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Title cannot be empty"
                });
            }

            if (title.trim().length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Title cannot exceed 100 characters"
                });
            }
        }

        // 3. Validate description
        if (description !== undefined) {
            if (
                typeof description !== "string" ||
                description.length > 1000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid description"
                });
            }
        }

        // 4. Validate status
        if (status !== undefined) {
            const allowedStatus = [
                "todo",
                "in-progress",
                "completed"
            ];

            if (!allowedStatus.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid task status"
                });
            }
        }

        // 5. Validate priority
        if (priority !== undefined) {
            const allowedPriority = [
                "low",
                "medium",
                "high"
            ];

            if (!allowedPriority.includes(priority)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid task priority"
                });
            }
        }

        // 6. Validate position
        if (position !== undefined) {
            if (
                !Number.isInteger(position) ||
                position < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid task position"
                });
            }
        }

        // 7. Validate due date
        let parsedDueDate;

        if (dueDate !== undefined) {
            if (dueDate === null || dueDate === "") {
                parsedDueDate = null;
            } else {
                if (
                    typeof dueDate !== "string" ||
                    Number.isNaN(Date.parse(dueDate))
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid due date"
                    });
                }

                parsedDueDate = new Date(dueDate);
            }
        }

        // 8. Prepare update object
        const updates = {};

        if (title !== undefined) {
            updates.title = title.trim();
        }

        if (description !== undefined) {
            updates.description = description.trim();
        }

        if (status !== undefined) {
            updates.status = status;
        }

        if (priority !== undefined) {
            updates.priority = priority;
        }

        if (dueDate !== undefined) {
            updates.dueDate = parsedDueDate;
        }

        if (position !== undefined) {
            updates.position = position;
        }

        // 9. Find the existing task before updating
        const existingTask = await Task.findOne({
            _id: req.params.id,
            user: req.user.id,
            isDeleted: false
        });

        if (!existingTask) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        // 10. Identify fields whose values actually changed
        const changedFields = Object.keys(updates).filter((field) => {
            const oldValue = existingTask[field];
            const newValue = updates[field];

            if (field === "dueDate") {
                const oldDate = oldValue
                    ? new Date(oldValue).getTime()
                    : null;

                const newDate = newValue
                    ? new Date(newValue).getTime()
                    : null;

                return oldDate !== newDate;
            }

            return oldValue !== newValue;
        });

        // 11. Avoid logging when nothing changed
        if (changedFields.length === 0) {
            return res.status(200).json({
                success: true,
                message: "No changes detected",
                task: existingTask
            });
        }

        // 12. Update the task
        const task = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id,
                isDeleted: false
            },
            {
                $set: updates
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        // 13. Log the correct activity
        await logActivity({
            task: task._id,
            actor: req.user.id,
            action: changedFields.includes("status")
                ? "task_status_changed"
                : "task_updated",
            scope: "personal",
            details: {
                title: task.title,
                updatedFields: changedFields
            }
        });

        // 14. Return updated task
        return res.status(200).json({
            success: true,
            message: "Task updated successfully",
            task
        });


    } catch (error) {
        console.error("Update task error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID or field value"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// Using PUT
const replaceTask = async (req, res) => {
    try {
        const {
            title,
            description,
            status,
            priority,
            dueDate,
            position
        } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid title is required"
            });
        }

        if (
            typeof description !== "string" ||
            description.length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid description is required"
            });
        }

        if (!["todo", "in-progress", "completed"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        if (!["low", "medium", "high"].includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task priority"
            });
        }

        let parsedDueDate = null;

        if (dueDate !== null && dueDate !== "") {
            if (
                typeof dueDate !== "string" ||
                Number.isNaN(Date.parse(dueDate))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid due date"
                });
            }

            parsedDueDate = new Date(dueDate);
        }

        const task = await Task.findOneAndReplace(
            {
                _id: req.params.id,
                user: req.user.id,
                isDeleted: false
            },
            {
                title: title.trim(),
                description: description.trim(),
                status,
                priority,
                dueDate: parsedDueDate,
                user: req.user.id
            },
            {
                new: true
            }
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Task replaced successfully",
            task
        });

    } catch (error) {
        console.error("Replace task error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
// Delete task
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
        isDeleted: false
      },
      {
        isDeleted: true,
        deletedAt: new Date()
      },
      { new: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }
    await logActivity({
        task: task._id,
        actor: req.user.id,
        action: "task_deleted",
        scope: "personal",
        details: {
            title: task.title,
        },
    });
    return res.status(200).json({
      success: true,
      message: "Task moved to trash"
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
const searchTasks = async (req, res) => {
    try {
        const { search } = req.query;

        if (!search || typeof search !== "string" || !search.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search keyword is required"
            });
        }

        const tasks = await Task.find({
        user: req.user.id,
        isDeleted: false,
        title: {
            $regex: search.trim(),
            $options: "i"
        }
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: tasks.length,
            tasks
        });

    } catch (error) {
        console.error("Search tasks error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

const filterTasks = async (req, res) => {
    try {
        const { status, priority } = req.query;

        const allowedStatus = [
            "todo",
            "in-progress",
            "completed"
        ];

        const allowedPriority = [
            "low",
            "medium",
            "high"
        ];

        if (status && !allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        if (priority && !allowedPriority.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task priority"
            });
        }

        const filter = {
        user: req.user.id,
        isDeleted: false
        };

        if (status) {
            filter.status = status;
        }

        if (priority) {
            filter.priority = priority;
        }

        const tasks = await Task.find(filter)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: tasks.length,
            tasks
        });

    } catch (error) {
        console.error("Filter tasks error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

// ==================================
// Get deleted tasks (Trash)
// ==================================
const getTrashTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user.id,
      isDeleted: true
    }).sort({ deletedAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    console.error("Get trash tasks error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// ==================================
// Restore deleted task
// ==================================
const restoreTask = async (req, res) => {
  try {
    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
        isDeleted: true
      },
      {
        $set: {
          isDeleted: false,
          deletedAt: null
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Deleted task not found"
      });
    }
    await logActivity({
        task: task._id,
        actor: req.user.id,
        action: "task_restored",
        scope: "personal",
        details: {
            title: task.title,
        },
    });
    return res.status(200).json({
      success: true,
      message: "Task restored successfully",
      task
    });
  } catch (error) {
    console.error("Restore task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// ==================================
// Permanently delete task
// ==================================
const permanentlyDeleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
      isDeleted: true
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Deleted task not found"
      });
    }
    await logActivity({
        task: task._id,
        actor: req.user.id,
        action: "task_permanently_deleted",
        scope: "personal",
        details: {
            title: task.title,
        },
    });
    return res.status(200).json({
      success: true,
      message: "Task permanently deleted"
    });
  } catch (error) {
    console.error("Permanent delete error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

module.exports = {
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
};
