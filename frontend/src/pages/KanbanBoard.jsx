
import { useEffect, useState } from "react";

import {
  DndContext,
  closestCorners,
  useDroppable
} from "@dnd-kit/core";

import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import {
  CalendarDays,
  AlertCircle,
  GripVertical,
  RefreshCw,
  CheckCircle2,
  Clock3,
  Circle,
  X,
  Trash2,
  Save,
  Plus
} from "lucide-react";

import {
  getDashboardTasks,
  createTask,
  updateTask,
  deleteTask
} from "../services/taskService";

// ==================================
// Kanban Columns
// ==================================

const columns = [
  {
    id: "todo",
    title: "To Do",
    icon: Circle,
    color: "blue"
  },
  {
    id: "in-progress",
    title: "In Progress",
    icon: Clock3,
    color: "amber"
  },
  {
    id: "completed",
    title: "Completed",
    icon: CheckCircle2,
    color: "green"
  }
];

// ==================================
// Priority Styles
// ==================================

const priorityStyles = {
  high: "bg-red-50 text-red-700 border-red-200",
  medium: "bg-orange-50 text-orange-700 border-orange-200",
  low: "bg-green-50 text-green-700 border-green-200"
};

// ==================================
// Date Helpers
// ==================================

const formatDate = (dateValue) => {
  if (!dateValue) return null;

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const isOverdue = (dateValue) => {
  if (!dateValue) return false;

  const dueDate = new Date(dateValue);

  if (Number.isNaN(dueDate.getTime())) return false;

  const today = new Date();

  dueDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return dueDate < today;
};

// ==================================
// Draggable Task Card
// ==================================

function TaskCard({ task, onOpen }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task._id
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
    zIndex: isDragging ? 10 : "auto"
  };

  const priority = task.priority || "low";

  const overdue =
    task.status !== "completed" &&
    isOverdue(task.dueDate);

  const formattedDueDate = formatDate(task.dueDate);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group cursor-pointer rounded-xl border bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isDragging
          ? "border-blue-400 shadow-lg"
          : "border-gray-200 hover:border-blue-200"
      }`}
      onClick={() => onOpen(task)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(task);
        }
      }}
    >
      {/* Card Header */}
      <div className="mb-3 flex items-start justify-between gap-2">

        <h3 className="text-sm font-semibold leading-5 text-gray-800">
          {task.title}
        </h3>

        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          className="shrink-0 cursor-grab touch-none text-gray-300 opacity-0 transition group-hover:opacity-100 active:cursor-grabbing"
          aria-label="Drag task"
        >
          <GripVertical size={17} />
        </button>

      </div>

      {/* Description */}
      {task.description ? (
        <p className="mb-4 line-clamp-2 text-xs leading-5 text-gray-500">
          {task.description}
        </p>
      ) : (
        <p className="mb-4 text-xs italic text-gray-400">
          No description
        </p>
      )}

      {/* Priority */}
      <div className="mb-3 flex items-center justify-between">

        <span className="text-xs font-medium text-gray-400">
          Priority
        </span>

        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
            priorityStyles[priority] || priorityStyles.low
          }`}
        >
          {priority}
        </span>

      </div>

      {/* Due Date */}
      {formattedDueDate && (
        <div className="flex items-center justify-between border-t border-gray-100 pt-3">

          <div
            className={`flex items-center gap-1.5 text-xs font-medium ${
              overdue
                ? "text-red-600"
                : "text-gray-500"
            }`}
          >
            {overdue ? (
              <AlertCircle size={14} />
            ) : (
              <CalendarDays size={14} />
            )}

            <span>
              {overdue ? "Overdue" : "Due date"}
            </span>
          </div>

          <span
            className={`text-xs font-semibold ${
              overdue
                ? "text-red-600"
                : "text-gray-600"
            }`}
          >
            {formattedDueDate}
          </span>

        </div>
      )}

    </div>
  );
}

// ==================================
// Kanban Column
// ==================================

function KanbanColumn({ column, columnTasks, onTaskOpen, onAddTask }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id
  });

  const ColumnIcon = column.icon;

  const headerStyles = {
    todo: "bg-blue-50 text-blue-700",
    "in-progress": "bg-amber-50 text-amber-700",
    completed: "bg-green-50 text-green-700"
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-80 flex-col rounded-2xl border p-4 transition-all duration-200 ${
        isOver
          ? "border-blue-300 bg-blue-50/70"
          : "border-gray-200 bg-gray-50"
      }`}
    >

      {/* Column Header */}
      <div className="mb-4 flex items-center justify-between">

        <div className="flex items-center gap-2">

          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              headerStyles[column.id]
            }`}
          >
            <ColumnIcon size={17} />
          </div>

          <h2 className="text-sm font-bold text-gray-800">
            {column.title}
          </h2>

        </div>

        <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-600">
          {columnTasks.length}
        </span>

      </div>

      {/* Add Task Button */}
      <button
        type="button"
        onClick={() => onAddTask(column.id)}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
      >
        <Plus size={16} />
        Add Task
      </button>

      {/* Task Cards */}
      <SortableContext
        items={columnTasks.map((task) => task._id)}
        strategy={verticalListSortingStrategy}
      >

        <div className="min-h-40 flex-1 space-y-3">

          {columnTasks.map((task) => (
            <TaskCard
                key={task._id}
                task={task}
                onOpen={onTaskOpen}
            />
            ))}

          {columnTasks.length === 0 && (
            <div className="flex min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-white/60">

              <p className="text-sm font-medium text-gray-400">
                No tasks yet
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Drag tasks here
              </p>

            </div>
          )}

        </div>

      </SortableContext>

    </div>
  );
}

function TaskDetailsModal({
  task,
  tasks,
  onClose,
  onSaved,
  onDeleted
}) {
  const [formData, setFormData] = useState({
    title: task.title || "",
    description: task.description || "",
    status: task.status || "todo",
    priority: task.priority || "medium",
    dueDate: task.dueDate
      ? (() => {
          const date = new Date(task.dueDate);
          if (Number.isNaN(date.getTime())) return "";
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          return `${year}-${month}-${day}`;
        })()
      : ""
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Save task changes
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      // If status changes, place task at the end
      // of its destination column.
      let position = task.position ?? 0;

      if (formData.status !== task.status) {
        const destinationTasks = tasks.filter(
          (item) =>
            item.status === formData.status &&
            item._id !== task._id
        );

        position = destinationTasks.reduce(
          (max, item) =>
            Math.max(max, item.position ?? 0),
          -1
        ) + 1;
      }

      const response = await updateTask(task._id, {
        ...formData,
        dueDate: formData.dueDate || null,
        position
      });

      onSaved(response.task);

    } catch (error) {
      console.error("Update task error:", error);

      setError(
        error.response?.data?.message ||
        "Failed to update task"
      );
    } finally {
      setSaving(false);
    }
  };

  // Soft delete task
  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Move this task to Trash?"
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteTask(task._id);

      onDeleted(task._id);

    } catch (error) {
      console.error("Delete task error:", error);

      setError(
        error.response?.data?.message ||
        "Failed to delete task"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-5">
          <div>
            <h2
              id="task-modal-title"
              className="text-lg font-bold text-gray-900"
            >
              Task Details
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              View and update your task information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving || deleting}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-5">

          {/* Title */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Task Title
            </label>

            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              maxLength={100}
              required
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100"            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100"              placeholder="Enter task description..."
            />
          </div>

          {/* Status and Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Status
              </label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100 [color-scheme:light]"              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Priority
              </label>

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100 [color-scheme:light]"              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

          </div>

          {/* Due Date */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Due Date
            </label>

            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100 [color-scheme:light]"            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-100 pt-5 sm:flex-row">

            <button
              type="button"
              onClick={handleDelete}
              disabled={saving || deleting}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={16} />
              {deleting ? "Deleting..." : "Move to Trash"}
            </button>

            <div className="flex gap-2">

              <button
                type="button"
                onClick={onClose}
                disabled={saving || deleting}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || deleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Changes"}
              </button>

            </div>

          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================
// Create Task Modal
// ==================================

function CreateTaskModal({ initialStatus, tasks, onClose, onCreated }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: initialStatus,
    priority: "medium",
    dueDate: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");

      const statusTasks = tasks.filter(
        (task) => task.status === formData.status
      );
      const position = statusTasks.reduce(
        (max, task) => Math.max(max, task.position ?? 0),
        -1
      ) + 1;

      const response = await createTask({
        ...formData,
        dueDate: formData.dueDate || null,
        position
      });

      if (!response?.task) {
        throw new Error("Task was created, but the server response did not include the task.");
      }

      onCreated(response.task);
    } catch (err) {
      console.error("Create task error:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to create task"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-5">
          <div>
            <h2 id="create-task-title" className="text-lg font-bold text-gray-900">
              Create New Task
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Add a task to your {columns.find((column) => column.id === formData.status)?.title} column
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label htmlFor="new-task-title" className="mb-2 block text-sm font-medium text-gray-700">
              Task Title
            </label>
            <input
              id="new-task-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              maxLength={100}
              required
              autoFocus
              placeholder="Enter task title"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="new-task-description" className="mb-2 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              id="new-task-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
              placeholder="Enter task description..."
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-task-status" className="mb-2 block text-sm font-medium text-gray-700">
                Status
              </label>
              <select
                id="new-task-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>{column.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-task-priority" className="mb-2 block text-sm font-medium text-gray-700">
                Priority
              </label>
              <select
                id="new-task-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-task-due-date" className="mb-2 block text-sm font-medium text-gray-700">
              Due Date
            </label>
            <input
              id="new-task-due-date"
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus size={16} />
              {saving ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================
// Kanban Board
// ==================================

function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [createTaskStatus, setCreateTaskStatus] = useState(null);
  const [success, setSuccess] = useState("");

  // Automatically dismiss success notifications.
  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(""), 3500);
    return () => clearTimeout(timer);
  }, [success]);

  // ==================================
  // Fetch Tasks
  // ==================================

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await getDashboardTasks();

      setTasks(response.tasks || []);

    } catch (error) {
      console.error("Fetch tasks error:", error);

      setError(
        error.response?.data?.message ||
        "Failed to load tasks"
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // ==================================
  // Handle Drag and Drop
  // ==================================

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const activeTask = tasks.find(
      (task) => task._id === active.id
    );

    if (!activeTask) return;

    const overTask = tasks.find(
      (task) => task._id === over.id
    );

    const overColumn = columns.find(
      (column) => column.id === over.id
    );

    const destinationStatus = overColumn
      ? overColumn.id
      : overTask?.status;

    if (!destinationStatus) return;

    const previousTasks = tasks;

    // Destination column tasks
    const destinationTasks = tasks
      .filter(
        (task) =>
          task.status === destinationStatus &&
          task._id !== active.id
      )
      .sort(
        (a, b) =>
          (a.position ?? 0) - (b.position ?? 0)
      );

    // Find drop position
    let newIndex = destinationTasks.length;

    if (overTask) {
      newIndex = destinationTasks.findIndex(
        (task) => task._id === overTask._id
      );

      if (newIndex === -1) {
        newIndex = destinationTasks.length;
      }
    }

    // Insert dragged task
    destinationTasks.splice(newIndex, 0, {
      ...activeTask,
      status: destinationStatus
    });

    // Update destination positions
    const updatedDestinationTasks =
      destinationTasks.map((task, index) => ({
        ...task,
        position: index
      }));

    // Update source column positions
    const sourceTasks =
      activeTask.status === destinationStatus
        ? []
        : tasks
            .filter(
              (task) =>
                task.status === activeTask.status &&
                task._id !== active.id
            )
            .sort(
              (a, b) =>
                (a.position ?? 0) - (b.position ?? 0)
            )
            .map((task, index) => ({
              ...task,
              position: index
            }));

    const updatedTasks = [
      ...tasks.filter(
        (task) =>
          task.status !== destinationStatus &&
          task._id !== active.id &&
          task.status !== activeTask.status
      ),
      ...updatedDestinationTasks,
      ...sourceTasks
    ];

    // Optimistic UI update
    setTasks(updatedTasks);

    try {
      const changedTasks = [
        ...updatedDestinationTasks,
        ...sourceTasks
      ];

      await Promise.all(
        changedTasks.map((task) =>
          updateTask(task._id, {
            status: task.status,
            position: task.position
          })
        )
      );

      setSuccess(
        activeTask.status !== destinationStatus
          ? "Task status updated successfully!"
          : "Task position updated successfully!"
      );

    } catch (error) {
      console.error("Failed to save task order:", error);
      console.error("Response:", error.response?.data);

      setTasks(previousTasks);

      setError(
        error.response?.data?.message ||
        "Failed to save task order"
      );
    }
  };

  // ==================================
  // Loading State
  // ==================================

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-gray-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading Task Board...
      </div>
    );
  }

  // ==================================
  // Error State
  // ==================================

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">

        <p className="text-sm font-medium text-red-700">
          {error}
        </p>

        <button
          onClick={fetchTasks}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Try Again
        </button>

      </div>
    );
  }

  // ==================================
  // Board UI
  // ==================================

  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;
const handleTaskCreated = (newTask) => {
  setTasks((previous) => [...previous, newTask]);
  setCreateTaskStatus(null);
  setSuccess("Task created successfully!");
};

const handleTaskSaved = (updatedTask) => {
  setTasks((previous) =>
    previous.map((task) =>
      task._id === updatedTask._id
        ? updatedTask
        : task
    )
  );

  setSelectedTask(null);
  setSuccess("Task updated successfully!");
};

const handleTaskDeleted = (taskId) => {
  setTasks((previous) =>
    previous.filter((task) => task._id !== taskId)
  );

  setSelectedTask(null);
  setSuccess("Task moved to Trash successfully!");
};
  return (
    <div className="space-y-6 p-4 md:p-6">

      {/* Success notification */}
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-[100] flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border border-emerald-200 bg-white px-5 py-4 text-sm font-semibold text-emerald-700 shadow-lg"
        >
          <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            My Task Board
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Organize your work and track your progress.
          </p>

        </div>

        <button
          onClick={fetchTasks}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>

      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">

          <p className="text-xs font-medium text-gray-500">
            Total Tasks
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {totalTasks}
          </p>

        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">

          <p className="text-xs font-medium text-gray-500">
            Completed
          </p>

          <p className="mt-2 text-2xl font-bold text-green-600">
            {completedTasks}
          </p>

        </div>

        <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:col-span-1">

          <p className="text-xs font-medium text-gray-500">
            Remaining
          </p>

          <p className="mt-2 text-2xl font-bold text-blue-600">
            {totalTasks - completedTasks}
          </p>

        </div>

      </div>

      {/* Drag and Drop Board */}
      <DndContext
        collisionDetection={closestCorners}
        onDragEnd={handleDragEnd}
      >

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">

          {columns.map((column) => {

            const columnTasks = tasks
              .filter(
                (task) => task.status === column.id
              )
              .sort(
                (a, b) =>
                  (a.position ?? 0) - (b.position ?? 0)
              );

            return (
              <KanbanColumn
                key={column.id}
                column={column}
                columnTasks={columnTasks}
                onTaskOpen={setSelectedTask}
                onAddTask={setCreateTaskStatus}
              />
            );
          })}

        </div>

      </DndContext>

      {createTaskStatus && (
        <CreateTaskModal
          initialStatus={createTaskStatus}
          tasks={tasks}
          onClose={() => setCreateTaskStatus(null)}
          onCreated={handleTaskCreated}
        />
      )}

      {selectedTask && (
            <TaskDetailsModal
                task={selectedTask}
                tasks={tasks}
                onClose={() => setSelectedTask(null)}
                onSaved={handleTaskSaved}
                onDeleted={handleTaskDeleted}
            />
            )}
    </div>
  );
}

export default KanbanBoard;
