
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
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
  Plus,
  Users,
  UserRound,
  ChevronDown,
  LayoutDashboard
} from "lucide-react";

import {
  getTeamTasks,
  createTeamTask,
  updateTeamTask,
  deleteTeamTask,
  getTeamMembers,
  getMyTeams,
  getTaskActivity,
} from "../services/teamService";

import { useParams, Link, useNavigate } from "react-router-dom";
import UserAvatar from "../components/UserAvatar";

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

const getAssignedMember = (item) => {
  if (!item) return null;
  // Mongoose populate returns a user object; older tasks may contain only IDs.
  return typeof item === "object" ? item : null;
};

const getMemberId = (item) => {
  if (!item) return "";
  return typeof item === "object" ? item._id : item;
};

// ==================================
// Draggable Task Card
// ==================================

function TaskCard({ task, onOpen, canDrag }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task._id,
    disabled: !canDrag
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

        {canDrag && (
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
        )}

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

      {/* Assigned team members */}
      <div className="mb-3 border-t border-slate-100 pt-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <Users size={13} /> Assigned to
        </div>
        {Array.isArray(task.assignedTo) && task.assignedTo.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {task.assignedTo.map((item, index) => {
              const member = getAssignedMember(item);
              const label = member?.name || member?.email || "Team member";
              return (
                <span key={getMemberId(item) || index} className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 py-1 pl-1 pr-2.5 text-[11px] font-semibold text-indigo-700">
                  <UserAvatar user={member || { name: label }} size="xs" />
                  <span className="max-w-28 truncate">{label}</span>
                </span>
              );
            })}
          </div>
        ) : (
          <span className="text-xs italic text-slate-400">Unassigned</span>
        )}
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

function KanbanColumn({
  column,
  columnTasks,
  onTaskOpen,
  onAddTask,
  canManageTasks
}) {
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
      {canManageTasks && (
        <button
          type="button"
          onClick={() => onAddTask(column.id)}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
        >
          <Plus size={16} />
          Add Task
        </button>
      )}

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
                canDrag={canManageTasks}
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
  teamId,
  task,
  tasks,
  members,
  canManageTasks,
  currentUserId,
  onClose,
  onSaved,
  onDeleted
}) {
  const isAssignedToCurrentUser = Array.isArray(task.assignedTo) &&
    task.assignedTo.some((item) => String(getMemberId(item)) === String(currentUserId));
  const canChangeStatus = canManageTasks || isAssignedToCurrentUser;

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
      : "",
    assignedTo: Array.isArray(task.assignedTo)
      ? task.assignedTo.map(getMemberId).filter(Boolean)
      : []
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleMemberChange = (userId, checked) => {
    setFormData((previous) => ({
      ...previous,
      assignedTo: checked
        ? [...new Set([...previous.assignedTo, userId])]
        : previous.assignedTo.filter((id) => id !== userId)
    }));
  };
useEffect(() => {
  const fetchActivity = async () => {
    if (!task?._id || !teamId) return;

    try {
      setActivityLoading(true);
      setActivityError("");

      const response = await getTaskActivity(teamId, task._id);

      setActivities(response.activities || []);
    } catch (error) {
      console.error("Failed to fetch task activity:", error);
      setActivityError("Unable to load activity history.");
    } finally {
      setActivityLoading(false);
    }
  };

  fetchActivity();
}, [teamId, task?._id]);
  // Save task changes
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (!canChangeStatus) {
        setError("You can change the status only of tasks assigned to you.");
        return;
      }

      // Members submit only status. Owners/admins can edit all fields.
      let updatePayload;
      if (canManageTasks) {
        let position = task.position ?? 0;
        if (formData.status !== task.status) {
          const destinationTasks = tasks.filter(
            (item) => item.status === formData.status && item._id !== task._id
          );
          position = destinationTasks.reduce(
            (max, item) => Math.max(max, item.position ?? 0),
            -1
          ) + 1;
        }
        updatePayload = {
          ...formData,
          dueDate: formData.dueDate || null,
          position
        };
      } else {
        // Backend intentionally permits members to submit only this field.
        updatePayload = { status: formData.status };
      }

      const response = await updateTeamTask(teamId, task._id, updatePayload);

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

      await deleteTeamTask(teamId, task._id);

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

const formatAssignedMembers = (ids) => {
  if (!ids || (Array.isArray(ids) && ids.length === 0)) {
    return "Unassigned";
  }

  const idList = Array.isArray(ids)
    ? ids
    : String(ids).split(",").filter(Boolean);

  return idList
    .map((id) => {
      const member = members.find(
        (item) => String(item.user?._id) === String(id)
      );

      return member?.user?.name || "Team member";
    })
    .join(", ");
};

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-3 sm:items-center sm:p-4"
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
        className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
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
              disabled={!canManageTasks}
              maxLength={100}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100"            />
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
              disabled={!canManageTasks}
              maxLength={1000}
              rows={4}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100"              placeholder="Enter task description..."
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
                disabled={!canChangeStatus}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100"              >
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
                disabled={!canManageTasks}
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
              disabled={!canManageTasks}
className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm !text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:!text-slate-700 disabled:opacity-100 [color-scheme:light]"            />
          </div>

          {/* Only owners/admins can change task assignments. */}
          {canManageTasks && (
          <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-xl bg-indigo-600 p-2 text-white"><Users size={16} /></span>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Assign team members</h3>
                <p className="text-xs text-slate-500">Select one or more active members</p>
              </div>
            </div>
            {members.length === 0 ? (
              <p className="rounded-xl bg-white p-3 text-sm text-slate-500">No active team members available.</p>
            ) : (
              <div className="max-h-44 space-y-2 overflow-y-auto">
                {members.map((member) => {
                  const user = member.user;
                  if (!user?._id) return null;
                  const checked = formData.assignedTo.includes(user._id);
                  return (
                    <label key={user._id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${checked ? "border-indigo-300 bg-indigo-100/70" : "border-slate-200 bg-white hover:border-indigo-200"}`}>
                      <input type="checkbox" checked={checked} onChange={(event) => handleMemberChange(user._id, event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <UserAvatar user={user} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">{user.name || "Unnamed member"}</span>
                        <span className="block truncate text-xs text-slate-500">{user.email}</span>
                      </span>
                      {checked && <CheckCircle2 size={17} className="text-indigo-600" />}
                    </label>
                  );
                })}
              </div>
            )}
          </section>
          )}

          {!canManageTasks && (
            <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
              You can update the status only when this task is assigned to you. Other task details are managed by team admins.
            </p>
          )}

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
              hidden={!canManageTasks}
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
        
        {/* Activity History */}
        
{/* Activity History */}
<section className="border-t border-gray-200 bg-slate-50/70 px-5 py-6">
  <div className="mb-5 flex items-center justify-between">
    <div>
      <h3 className="text-base font-bold text-gray-900">
        Activity History
      </h3>
      <p className="mt-1 text-xs text-gray-500">
        Recent updates and task changes
      </p>
    </div>

    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
      {activities.length} {activities.length === 1 ? "event" : "events"}
    </span>
  </div>

  {activityLoading ? (
    <p className="py-5 text-center text-sm text-gray-500">
      Loading activity...
    </p>
  ) : activityError ? (
    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
      {activityError}
    </p>
  ) : activities.length === 0 ? (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center">
      <Clock3 className="mx-auto mb-2 text-gray-400" size={25} />
      <p className="text-sm font-medium text-gray-600">
        No activity yet
      </p>
      <p className="mt-1 text-xs text-gray-400">
        Task updates will appear here.
      </p>
    </div>
  ) : (
    <div className="relative space-y-5">
      {activities.map((activity, index) => {
        const actionLabels = {
          task_created: "created this task",
          task_updated: "updated this task",
          task_status_changed: "changed the task status",
          task_assigned: "assigned this task",
          task_reassigned: "changed task assignments",
          task_deleted: "moved this task to Trash",
          task_restored: "restored this task",
          task_permanently_deleted: "permanently deleted this task"
        };

        const actionIcons = {
          task_created: Plus,
          task_updated: Save,
          task_status_changed: RefreshCw,
          task_assigned: UserRound,
          task_reassigned: Users,
          task_deleted: Trash2,
          task_restored: RefreshCw,
          task_permanently_deleted: Trash2
        };

        const ActionIcon = actionIcons[activity.action] || Clock3;

        return (
          <div key={activity._id} className="relative flex gap-3">
            {index !== activities.length - 1 && (
              <div className="absolute left-4 top-9 h-full w-px bg-gray-200" />
            )}

            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-white text-blue-600 shadow-sm">
              <ActionIcon size={15} />
            </div>

            <div className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
              <div className="flex items-center gap-2">
                <UserAvatar user={activity.actor} size="sm" />
                <p className="text-sm text-gray-800">
                  <span className="font-semibold">
                    {activity.actor?.name || "Someone"}
                  </span>{" "}
                  {actionLabels[activity.action] ||
                    activity.action?.replaceAll("_", " ")}
                </p>
              </div>

              {activity.details &&
                Object.entries(activity.details).map(([key, value]) => {
                  const isChange =
                    value !== null &&
                    typeof value === "object" &&
                    !Array.isArray(value) &&
                    ("from" in value || "to" in value);

                  return (
                    <div
                      key={key}
                      className="mt-2 rounded-lg bg-gray-50 px-3 py-2"
                    >
                      <p className="text-xs font-semibold capitalize text-gray-500">
                        {key.replaceAll("_", " ")}
                      </p>

                      {isChange ? (
                        <p className="mt-1 text-xs text-gray-700">
                          {key === "assignedTo"
                            ? formatAssignedMembers(value.from)
                            : String(value.from ?? "—")}

                          <span className="mx-2 text-gray-400">
                            →
                          </span>

                          <span className="font-semibold">
                            {key === "assignedTo"
                              ? formatAssignedMembers(value.to)
                              : String(value.to ?? "—")}
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1 break-words text-xs text-gray-700">
                          {Array.isArray(value)
                            ? key === "assignedTo"
                              ? formatAssignedMembers(value)
                              : value.join(", ")
                            : value && typeof value === "object"
                              ? JSON.stringify(value)
                              : String(value ?? "—")}
                        </p>
                      )}
                    </div>
                  );
                })}

              <p className="mt-3 text-[11px] text-gray-400">
                {new Date(activity.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  )}
</section>


      </div>
    </div>
  );
}

// ==================================
// Create Task Modal
// ==================================

function CreateTaskModal({
  teamId,
  initialStatus,
  tasks,
  members,
  onClose,
  onCreated
}) {
  const [formData, setFormData] = useState({
  title: "",
  description: "",
  status: initialStatus,
  priority: "medium",
  dueDate: "",
  assignedTo: []
});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };
const handleMemberChange = (userId, checked) => {
  setFormData((previous) => ({
    ...previous,
    assignedTo: checked
      ? [...previous.assignedTo, userId]
      : previous.assignedTo.filter((id) => id !== userId)
  }));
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

     const response = await createTeamTask(teamId, {
        ...formData,
        dueDate: formData.dueDate || null,
        position,
        assignedTo: formData.assignedTo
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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-3 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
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
          {/* Assign Team Members */}
            <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
                Assign Team Members
            </label>

            {members.length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
                No active team members available.
                </p>
            ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-gray-200 p-3">
                {members.map((member) => {
                    const user = member.user;

                    if (!user) return null;

                    return (
                    <label
                        key={user._id}
                        className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-gray-50"
                    >
                        <input
                        type="checkbox"
                        checked={formData.assignedTo.includes(user._id)}
                        onChange={(event) =>
                            handleMemberChange(user._id, event.target.checked)
                        }
                        className="h-4 w-4 rounded border-gray-300 text-blue-600"
                        />

                        <UserAvatar user={user} size="sm" />
                        <div>
                        <p className="text-sm font-medium text-gray-800">
                            {user.name}
                        </p>
                        <p className="text-xs text-gray-500">
                            {user.email}
                        </p>
                        </div>
                    </label>
                    );
                })}
                </div>
            )}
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
// Team Task Board
// ==================================

function TeamTaskBoard() {
  const { id: teamId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [createTaskStatus, setCreateTaskStatus] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const currentUserId = user?._id || user?.id;
  const currentMembership = members.find(
    (member) =>
      String(member.user?._id) === String(currentUserId) &&
      member.status === "active"
  );

  const currentRole = currentMembership?.role;
  const canManageTasks = ["owner", "admin"].includes(currentRole);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timeoutId = window.setTimeout(() => setSuccessMessage(""), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const fetchBoardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [taskData, memberData, teamData] = await Promise.all([
        getTeamTasks(teamId),
        getTeamMembers(teamId),
        getMyTeams(),
      ]);

      setTasks(taskData.tasks || []);
      setTeams(teamData.teams || []);
      setMembers(
        (memberData.members || []).filter(
          (member) => member.status === "active"
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load team task board"
      );
    } finally {
      setLoading(false);
    }
  };

  const getTeamRecord = (item) => item?.team || item;
  const selectedTeam = teams.map(getTeamRecord).find((team) => String(team?._id) === String(teamId));

  useEffect(() => {
    fetchBoardData();
  }, [teamId]);

  const handleDragEnd = async ({ active, over }) => {
    if (!canManageTasks || !over || active.id === over.id) return;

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

    const destinationTasks = tasks
      .filter(
        (task) =>
          task.status === destinationStatus &&
          task._id !== active.id
      )
      .sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0)
      );

    let newIndex = destinationTasks.length;

    if (overTask) {
      newIndex = destinationTasks.findIndex(
        (task) => task._id === overTask._id
      );

      if (newIndex === -1) {
        newIndex = destinationTasks.length;
      }
    }

    destinationTasks.splice(newIndex, 0, {
      ...activeTask,
      status: destinationStatus,
    });

    const updatedDestinationTasks = destinationTasks.map(
      (task, index) => ({
        ...task,
        position: index,
      })
    );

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
              position: index,
            }));

    const updatedTasks = [
      ...tasks.filter(
        (task) =>
          task.status !== destinationStatus &&
          task._id !== active.id &&
          task.status !== activeTask.status
      ),
      ...updatedDestinationTasks,
      ...sourceTasks,
    ];

    setTasks(updatedTasks);
    setError("");

    try {
      const changedTasks = [
        ...updatedDestinationTasks,
        ...sourceTasks,
      ];

      await Promise.all(
        changedTasks.map((task) =>
          updateTeamTask(teamId, task._id, {
            status: task.status,
            position: task.position,
          })
        )
      );
      setSuccessMessage("Task status and board order updated successfully!");
    } catch (err) {
      setTasks(previousTasks);

      setError(
        err.response?.data?.message ||
        "Failed to update task status"
      );
    }
  };

  const handleTaskCreated = (newTask) => {
    setTasks((previous) => [...previous, newTask]);
    setCreateTaskStatus(null);

    setSuccessMessage("Task created successfully!");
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
    setSuccessMessage("Task updated successfully!");
  };

  const handleTaskDeleted = (taskId) => {
    setTasks((previous) =>
      previous.filter((task) => task._id !== taskId)
    );

    setSelectedTask(null);
    setSuccessMessage("Task moved to Trash successfully!");
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-gray-500">
        Loading Team Task Board...
      </div>
    );
  }

  if (error && tasks.length === 0) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-700">{error}</p>

        <button
          onClick={fetchBoardData}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  return (
    <div className="min-h-screen space-y-6 bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/40 p-4 md:p-6">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to={`/teams/${teamId}`}
            className="text-sm text-blue-600 hover:underline"
          >
            ← Back to Team
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Team Task Board
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              <Users size={13} /> Collaboration space
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Plan work, assign owners and track your team's progress.</p>
          <div className="mt-4 max-w-sm">
            <label htmlFor="switch-team" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Current team</label>
            <div className="relative">
              <LayoutDashboard size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-indigo-500" />
              <select id="switch-team" value={teamId} onChange={(event) => navigate(`/teams/${event.target.value}/board`)} className="w-full appearance-none rounded-xl border border-indigo-100 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-slate-800 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100">
                {teams.map((item) => {
                  const team = getTeamRecord(item);
                  if (!team?._id) return null;
                  return <option key={team._id} value={team._id}>{team.name || "Team"}</option>;
                })}
                {!teams.length && <option value={teamId}>{selectedTeam?.name || "Current team"}</option>}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <button
          onClick={fetchBoardData}
          className="rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} className="mr-2 inline" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-700">
          {successMessage}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Total Tasks</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{tasks.length}</p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Completed</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {completedTasks}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-sky-100 bg-gradient-to-br from-white to-sky-50 p-4 shadow-sm sm:col-span-1">
          <p className="text-xs text-gray-500">Remaining</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {tasks.length - completedTasks}
          </p>
        </div>
      </div>

      <DndContext
        collisionDetection={closestCorners}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {columns.map((column) => {
            const columnTasks = tasks
              .filter((task) => task.status === column.id)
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
                canManageTasks={canManageTasks}
              />
            );
          })}
        </div>
      </DndContext>

      {createTaskStatus && (
        <CreateTaskModal
          teamId={teamId}
          initialStatus={createTaskStatus}
          tasks={tasks}
          members={members}
          onClose={() => setCreateTaskStatus(null)}
          onCreated={handleTaskCreated}
        />
      )}

      {selectedTask && (
        <TaskDetailsModal
          teamId={teamId}
          task={selectedTask}
          tasks={tasks}
          members={members}
          canManageTasks={canManageTasks}
          currentUserId={currentUserId}
          onClose={() => setSelectedTask(null)}
          onSaved={handleTaskSaved}
          onDeleted={handleTaskDeleted}
        />
      )}
    </div>
  );
}

export default TeamTaskBoard;
