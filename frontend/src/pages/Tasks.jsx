import { useCallback, useEffect, useState } from "react";
import {
  getDashboardTasks,
  createTask,
  updateTask,
  deleteTask,
} from "../services/taskService";
import {
  getMyTeams,
  getTeamTasks,
  getTeamMembers,
  createTeamTask,
  updateTeamTask,
  deleteTeamTask,
} from "../services/teamService";

const emptyForm = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  assignedTo: [],
};

function getTeamId(team) {
  return team?._id || team?.team?._id || team?.id || "";
}

function getTeamName(team) {
  return team?.name || team?.team?.name || "Unnamed team";
}

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(""); // Empty means personal tasks.
  const [loading, setLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const isTeamTask = Boolean(selectedTeamId);

  const fetchTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);
      const response = await getMyTeams();
      setTeams(Array.isArray(response.teams) ? response.teams : []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch teams");
    } finally {
      setTeamsLoading(false);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      if (selectedTeamId) {
        const response = await getTeamTasks(selectedTeamId);
        setTasks(Array.isArray(response.tasks) ? response.tasks : []);
      } else {
        const response = await getDashboardTasks();
        setTasks(Array.isArray(response.tasks) ? response.tasks : []);
      }
    } catch (err) {
      setTasks([]);
      setError(err.response?.data?.message || "Unable to fetch tasks");
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  const fetchMembers = useCallback(async (teamId) => {
    if (!teamId) {
      setMembers([]);
      return;
    }
    try {
      setMembersLoading(true);
      const response = await getTeamMembers(teamId);
      const activeMembers = (response.members || []).filter(
        (member) => member.status === "active" && member.user?._id
      );
      setMembers(activeMembers);
    } catch (err) {
      setMembers([]);
      setError(err.response?.data?.message || "Unable to fetch team members");
    } finally {
      setMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchMembers(selectedTeamId);
  }, [selectedTeamId, fetchMembers]);

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingTaskId(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleMemberChange = (userId) => {
    setFormData((previous) => ({
      ...previous,
      assignedTo: previous.assignedTo.includes(userId)
        ? previous.assignedTo.filter((id) => id !== userId)
        : [...previous.assignedTo, userId],
    }));
  };

  const handleEdit = (task) => {
    const taskTeamId = task.team?._id || task.team || "";
    if ((taskTeamId || "") !== selectedTeamId) {
      setError("Please select the task's team before editing it.");
      return;
    }
    setEditingTaskId(task._id);
    setFormData({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "todo",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
      assignedTo: Array.isArray(task.assignedTo)
        ? task.assignedTo.map((member) => (typeof member === "object" ? member._id : member)).filter(Boolean)
        : [],
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
      };

      if (selectedTeamId) {
        payload.assignedTo = formData.assignedTo;
        if (editingTaskId) {
          await updateTeamTask(selectedTeamId, editingTaskId, payload);
          setSuccess("Team task updated successfully!");
        } else {
          await createTeamTask(selectedTeamId, payload);
          setSuccess("Team task created successfully!");
        }
      } else if (editingTaskId) {
        await updateTask(editingTaskId, payload);
        setSuccess("Task updated successfully!");
      } else {
        await createTask(payload);
        setSuccess("Task created successfully!");
      }

      resetForm();
      setShowForm(false);
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save task");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      setError("");
      setSuccess("");
      if (selectedTeamId) {
        await deleteTeamTask(selectedTeamId, taskId);
        setSuccess("Team task moved to trash successfully!");
      } else {
        await deleteTask(taskId);
        setSuccess("Task deleted successfully!");
      }
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete task");
    }
  };

  const handleTeamFilterChange = (event) => {
    setSelectedTeamId(event.target.value);
    setShowForm(false);
    resetForm();
    setError("");
    setSuccess("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">All Tasks</h2>
          <p className="mt-1 text-gray-500">Manage and track your personal and team tasks.</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
          + Create Task
        </button>
      </div>

      <div className="max-w-sm rounded-xl bg-white p-4 shadow-sm">
        <label htmlFor="taskTeamFilter" className="mb-2 block text-sm font-medium text-gray-700">
          Show tasks for
        </label>
        <select
          id="taskTeamFilter"
          value={selectedTeamId}
          onChange={handleTeamFilterChange}
          disabled={teamsLoading}
          className="w-full rounded-lg border border-gray-300 px-4 py-3"
        >
          <option value="">Personal Tasks</option>
          {teams.map((team) => (
            <option key={getTeamId(team)} value={getTeamId(team)}>
              {getTeamName(team)}
            </option>
          ))}
        </select>
        {teamsLoading && <p className="mt-2 text-xs text-gray-500">Loading teams...</p>}
      </div>

      {success && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {showForm && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-5 text-lg font-semibold text-gray-800">
            {editingTaskId ? "Edit Task" : "Create New Task"}
            {isTeamTask && <span className="ml-2 text-sm font-normal text-blue-600">({getTeamName(teams.find((team) => getTeamId(team) === selectedTeamId))})</span>}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Task Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter task title"
                required
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter task description"
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {isTeamTask && (
              <div className="rounded-lg border border-gray-200 p-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-700">Assign Team Members</h4>
                {membersLoading ? (
                  <p className="text-sm text-gray-500">Loading team members...</p>
                ) : members.length === 0 ? (
                  <p className="text-sm text-gray-500">No active team members available.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {members.map((member) => {
                      const user = member.user;
                      const displayName = user.username || user.name || user.email || "Team member";
                      return (
                        <label key={user._id} className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-gray-50">
                          <input
                            type="checkbox"
                            checked={formData.assignedTo.includes(user._id)}
                            onChange={() => handleMemberChange(user._id)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600"
                          />
                          <span className="text-sm text-gray-700">{displayName}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Priority</label>
                <select name="priority" value={formData.priority} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-4 py-3">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Status</label>
                <select name="status" value={formData.status} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-4 py-3">
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Due Date</label>
              <input type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} className="w-full rounded-lg border border-gray-300 px-4 py-3" />
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={saving || membersLoading} className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                {saving ? "Saving..." : editingTaskId ? "Update Task" : "Save Task"}
              </button>
              <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-lg bg-white p-4 shadow-sm">
        <p className="text-sm text-gray-500">{isTeamTask ? "Team Tasks" : "Personal Tasks"}</p>
        <h3 className="mt-1 text-2xl font-bold text-gray-800">{tasks.length}</h3>
      </div>

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-gray-500">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="p-8 text-center text-gray-500">No tasks found. Create your first task.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-4">Task</th>
                  {isTeamTask && <th className="px-5 py-4">Assigned To</th>}
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Due Date</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task._id} className="border-t hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">{task.title}</p>
                      <p className="mt-1 text-gray-500">{task.description}</p>
                    </td>
                    {isTeamTask && (
                      <td className="px-5 py-4 text-gray-600">
                        {Array.isArray(task.assignedTo) && task.assignedTo.length > 0
                          ? task.assignedTo.map((person) => typeof person === "object" ? (person.username || person.name || person.email || "Member") : "Member").join(", ")
                          : "Unassigned"}
                      </td>
                    )}
                    <td className="px-5 py-4 capitalize">{task.priority}</td>
                    <td className="px-5 py-4 capitalize">{(task.status || "todo").replace("-", " ")}</td>
                    <td className="px-5 py-4 text-gray-500">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => handleEdit(task)} className="font-medium text-blue-600 hover:text-blue-800">Edit</button>
                        <button type="button" onClick={() => handleDelete(task._id)} className="font-medium text-red-600 hover:text-red-800">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Tasks;
