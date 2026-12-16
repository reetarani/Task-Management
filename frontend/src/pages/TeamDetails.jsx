
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import {
  getTeamMembers,
  inviteTeamMember,
  createTeamTask,
  getTeamTasks,
  updateTeamTask,
  deleteTeamTask,
  resendTeamInvitation,
  updateTeamMemberRole,
  removeTeamMember
} from "../services/teamService";

const TeamDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  // Team members
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  // Team tasks
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    dueDate: "",
    assignedTo: [],
  });

  const [editingTaskId, setEditingTaskId] = useState(null);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [resendingMemberId, setResendingMemberId] = useState(null);
  const [savingTask, setSavingTask] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState(null);
  const [removingMemberId, setRemovingMemberId] = useState(null);
  // Messages
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch members
  const fetchMembers = async () => {
    const data = await getTeamMembers(id);
    setMembers(data.members || []);
  };

  // Fetch team tasks
  const fetchTasks = async () => {
    const data = await getTeamTasks(id);
    setTasks(data.tasks || []);
  };
const isOwner = members.some(
  (member) =>
    String(member.user?._id) === String(user?.id) &&
    member.role === "owner" &&
    member.status === "active"
);

  // Initial data loading
  const fetchTeamData = async () => {
    try {
      setLoading(true);
      setError("");

      await Promise.all([fetchMembers(), fetchTasks()]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load team information"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamData();
  }, [id]);

  // Invite member
  const handleInvite = async (e) => {
    e.preventDefault();

    try {
      setInviting(true);
      setError("");
      setMessage("");

      const data = await inviteTeamMember(id, email.trim());

      setMessage(data.message || "Invitation created successfully");
      setEmail("");

      await fetchMembers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to invite member"
      );
    } finally {
      setInviting(false);
    }
  };

// Resend team invitation
const handleResendInvitation = async (memberId) => {
  try {
    setResendingMemberId(memberId);
    setError("");
    setMessage("");

    const data = await resendTeamInvitation(id, memberId);

    setMessage(
      data.message || "Invitation resent successfully"
    );

    await fetchMembers();

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Failed to resend invitation"
    );
  } finally {
    setResendingMemberId(null);
  }
};
// Update team member role
const handleRoleChange = async (memberId, newRole) => {
  try {
    setUpdatingMemberId(memberId);
    setError("");
    setMessage("");

    const data = await updateTeamMemberRole(id, memberId, newRole);

    setMessage(data.message || "Member role updated successfully");

    await fetchMembers();
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Failed to update member role"
    );
  } finally {
    setUpdatingMemberId(null);
  }
};
// Remove team member
const handleRemoveMember = async (member) => {
  const confirmed = window.confirm(
    `Are you sure you want to remove ${member.user?.name || member.user?.email} from this team?`
  );

  if (!confirmed) return;

  try {
    setRemovingMemberId(member._id);
    setError("");
    setMessage("");

    const data = await removeTeamMember(id, member._id);

    setMessage(data.message || "Team member removed successfully");

    // Refresh members and tasks
    await Promise.all([fetchMembers(), fetchTasks()]);

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Failed to remove team member"
    );
  } finally {
    setRemovingMemberId(null);
  }
};
  // Handle task form changes
  const handleTaskChange = (e) => {
    const { name, value } = e.target;

    setTaskForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Reset task form
  const resetTaskForm = () => {
    setTaskForm({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: "",
      assignedTo: [],
    });

    setEditingTaskId(null);
  };

  // Create or update task
  const handleTaskSubmit = async (e) => {
    e.preventDefault();

    try {
      setSavingTask(true);
      setError("");
      setMessage("");

      const taskData = {
        ...taskForm,
        dueDate: taskForm.dueDate || null,
      };

      if (editingTaskId) {
        await updateTeamTask(id, editingTaskId, taskData);
        setMessage("Team task updated successfully");
      } else {
        await createTeamTask(id, taskData);
        setMessage("Team task created successfully");
      }

      resetTaskForm();
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to save team task"
      );
    } finally {
      setSavingTask(false);
    }
  };

  // Edit task
  const handleEditTask = (task) => {
    setEditingTaskId(task._id);

    setTaskForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "todo",
      priority: task.priority || "medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().slice(0, 10)
        : "",
      assignedTo: (task.assignedTo || []).map((user) =>
        typeof user === "string" ? user : user._id
      ),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete task (move to trash)
  const handleDeleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Move this task to Team Trash?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await deleteTeamTask(id, taskId);

      setMessage("Team task moved to trash");
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to delete team task"
      );
    }
  };

  if (loading) {
    return <p className="p-6">Loading team information...</p>;
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <Link
          to="/teams"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Teams
        </Link>
        
        <h1 className="mt-3 text-2xl font-bold text-gray-800">
          Team Management
        </h1>

        <p className="mt-1 text-gray-500">
          Manage members and collaborate on team tasks.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={`/teams/${id}/dashboard`}
            className="inline-flex items-center rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
          >
            Team Dashboard
          </Link>

          <Link
            to={`/teams/${id}/board`}
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Team Task Board
          </Link>

          <Link
            to={`/teams/${id}/trash`}
            className="inline-flex items-center rounded-lg bg-red-100 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-200"
          >
            View Team Trash
          </Link>
        </div>
      </div>
      
      

      {/* Messages */}
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-green-700">
          {message}
        </div>
      )}

      {/* Invite Member */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          Invite a Member
        </h2>

        <form
          onSubmit={handleInvite}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            placeholder="Enter registered user's email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={inviting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {inviting ? "Inviting..." : "Invite Member"}
          </button>
        </form>

        <p className="mt-2 text-xs text-gray-500">
          Only registered users can currently be invited.
        </p>
      </div>

      {/* Team Members */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          Members ({members.length})
        </h2>

        {members.length === 0 ? (
          <p className="text-gray-500">No members found.</p>
        ) : (
          <div className="divide-y">
            {members.map((member) => (
              <div
                key={member._id}
                className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {member.user?.name ||
                      member.user?.username ||
                      "Unknown User"}
                  </p>

                  <p className="text-sm text-gray-500">
                    {member.user?.email}
                  </p>
                </div>

                
              
<div className="flex flex-wrap items-center gap-2">

  {isOwner && member.role !== "owner" && member.status === "active" ? (
    <select
      value={member.role}
      onChange={(e) =>
        handleRoleChange(member._id, e.target.value)
      }
      disabled={updatingMemberId === member._id}
      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
    >
      <option value="member">Member</option>
      <option value="admin">Admin</option>
    </select>
  ) : (
    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs">
      {member.role}
    </span>
  )}

  <span
    className={`rounded-full px-3 py-1 text-xs ${
      member.status === "active"
        ? "bg-green-100 text-green-700"
        : "bg-yellow-100 text-yellow-700"
    }`}
  >
    {member.status}
  </span>

  {member.status === "pending" && (
    <button
      type="button"
      onClick={() => handleResendInvitation(member._id)}
      disabled={resendingMemberId === member._id}
      className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
    >
      {resendingMemberId === member._id
        ? "Sending..."
        : "Resend Invitation"}
    </button>
  )}

  {isOwner && member.role !== "owner" && member.status === "active" && (
    <button
      type="button"
      onClick={() => handleRemoveMember(member)}
      disabled={removingMemberId === member._id}
      className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
    >
      {removingMemberId === member._id
        ? "Removing..."
        : "Remove"}
    </button>
  )}

</div>


              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Task */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {editingTaskId ? "Edit Team Task" : "Create Team Task"}
        </h2>

        <form onSubmit={handleTaskSubmit} className="space-y-4">

          <div>
            <label className="mb-1 block text-sm font-medium">
              Task Title
            </label>

            <input
              type="text"
              name="title"
              value={taskForm.title}
              onChange={handleTaskChange}
              placeholder="Enter task title"
              required
              className="w-full rounded-lg border px-4 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Description
            </label>

            <textarea
              name="description"
              value={taskForm.description}
              onChange={handleTaskChange}
              placeholder="Enter task description"
              rows="3"
              className="w-full rounded-lg border px-4 py-2"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-1 block text-sm font-medium">
                Status
              </label>

              <select
                name="status"
                value={taskForm.status}
                onChange={handleTaskChange}
                className="w-full rounded-lg border px-4 py-2"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Priority
              </label>

              <select
                name="priority"
                value={taskForm.priority}
                onChange={handleTaskChange}
                className="w-full rounded-lg border px-4 py-2"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Due Date
            </label>

            <input
              type="date"
              name="dueDate"
              value={taskForm.dueDate}
              onChange={handleTaskChange}
              className="w-full rounded-lg border px-4 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Assign Team Members
            </label>

            <select
              multiple
              value={taskForm.assignedTo}
              onChange={(e) => {
                const selected = Array.from(
                  e.target.selectedOptions,
                  (option) => option.value
                );

                setTaskForm((prev) => ({
                  ...prev,
                  assignedTo: selected,
                }));
              }}
              className="w-full rounded-lg border px-4 py-2"
            >
              {members
                .filter((member) => member.status === "active")
                .map((member) => (
                  <option
                    key={member.user?._id}
                    value={member.user?._id}
                  >
                    {member.user?.name ||
                      member.user?.username ||
                      member.user?.email}
                  </option>
                ))}
            </select>

            <p className="mt-1 text-xs text-gray-500">
              Hold Ctrl (Windows) to select multiple members.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={savingTask}
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {savingTask
                ? "Saving..."
                : editingTaskId
                ? "Update Task"
                : "Create Task"}
            </button>

            {editingTaskId && (
              <button
                type="button"
                onClick={resetTaskForm}
                className="rounded-lg border px-5 py-2 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Team Tasks */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Team Tasks ({tasks.length})
          </h2>

          <span className="text-sm text-gray-500">
            Active tasks
          </span>
        </div>

        {tasks.length === 0 ? (
          <p className="text-gray-500">
            No active team tasks found. Create your first task above.
          </p>
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <div
                key={task._id}
                className="rounded-lg border p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row">

                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-800">
                      {task.title}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {task.description || "No description"}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                        {task.status}
                      </span>

                      <span className="rounded-full bg-purple-50 px-3 py-1 text-xs text-purple-700">
                        {task.priority} priority
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Assigned to:{" "}
                      {task.assignedTo?.length
                        ? task.assignedTo
                            .map((user) =>
                              user.name ||
                              user.username ||
                              user.email
                            )
                            .join(", ")
                        : "Unassigned"}
                    </p>

                    {task.dueDate && (
                      <p className="mt-1 text-xs text-gray-500">
                        Due:{" "}
                        {new Date(task.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditTask(task)}
                      className="rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-700 hover:bg-yellow-100"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task._id)}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default TeamDetails;
