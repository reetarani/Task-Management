
import { useEffect, useState } from "react";
import { getDashboardTasks, 
        createTask, 
        updateTask,
        deleteTask
        } from "../services/taskService";

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [showForm, setShowForm] = useState(false);

const [formData, setFormData] = useState({
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: ""
});

const [saving, setSaving] = useState(false);
const [success, setSuccess] = useState("");

  // Fetch all tasks
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDashboardTasks();

      setTasks(response.tasks);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to fetch tasks"
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch tasks when component loads
  useEffect(() => {
    fetchTasks();
  }, []);

  if (loading) {
    return <p className="text-gray-600">Loading tasks...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }
// Handle form input changes
const handleChange = (e) => {
  const { name, value } = e.target;

  setFormData((prev) => ({
    ...prev,
    [name]: value
  }));
};
// Open form with existing task details
const handleEdit = (task) => {
  console.log("Edit clicked:", task);

  setEditingTaskId(task._id);

  setFormData({
    title: task.title || "",
    description: task.description || "",
    status: task.status || "todo",
    priority: task.priority || "medium",
    dueDate: task.dueDate
      ? new Date(task.dueDate).toISOString().split("T")[0]
      : ""
  });

  setShowForm(true);
  setError("");
  setSuccess("");
};
// Handle task creation or update
const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    setSaving(true);
    setError("");
    setSuccess("");

    if (editingTaskId) {
      await updateTask(editingTaskId, formData);
      setSuccess("Task updated successfully!");
    } else {
      await createTask(formData);
      setSuccess("Task created successfully!");
    }

    setFormData({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: ""
    });

    setEditingTaskId(null);
    setShowForm(false);

    await fetchTasks();

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to save task"
    );
  } finally {
    setSaving(false);
  }
};
// Delete task
const handleDelete = async (taskId) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this task?"
  );

  if (!confirmed) return;

  try {
    setError("");
    setSuccess("");

    await deleteTask(taskId);

    setSuccess("Task deleted successfully!");

    await fetchTasks();

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to delete task"
    );
  }
};
  return (
    <div className="space-y-6">
        
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            All Tasks
          </h2>

          <p className="mt-1 text-gray-500">
            Manage and track all your tasks.
          </p>
        </div>

        <button
        onClick={() => {
            setShowForm(!showForm);
            setError("");
            setSuccess("");
        }}
        className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
        >
        {showForm ? "Cancel" : "+ Create Task"}
        </button>
      </div>
        {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
        </p>
        )}
        {/* Create Task Form */}
        {showForm && (
        <div className="rounded-xl bg-white p-6 shadow-sm">

            <h3 className="mb-5 text-lg font-semibold text-gray-800">
            {editingTaskId ? "Edit Task" : "Create New Task"}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">

            <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                Task Title
                </label>

                <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter task title"
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                Description
                </label>

                <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter task description"
                rows="3"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                    Priority
                </label>

                <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </select>
                </div>

                <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                    Status
                </label>

                <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3"
                >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>
                </div>

            </div>

            <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                Due Date
                </label>

                <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3"
                />
            </div>

            <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
                {saving
                ? "Saving..."
                : editingTaskId
                    ? "Update Task"
                    : "Save Task"}
            </button>

            </form>
        </div>
        )}

      {/* Task Count */}
      <div className="rounded-lg bg-white p-4 shadow-sm">
        <p className="text-sm text-gray-500">
          Total Tasks
        </p>

        <h3 className="mt-1 text-2xl font-bold text-gray-800">
          {tasks.length}
        </h3>
      </div>

      {/* Tasks Table */}
      <div className="overflow-hidden rounded-xl bg-white shadow-sm">

        {tasks.length === 0 ? (
          <p className="p-8 text-center text-gray-500">
            No tasks found. Create your first task.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-4">Task</th>
                  <th className="px-5 py-4">Priority</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Due Date</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {tasks.map((task) => (
                  <tr
                    key={task._id}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">
                        {task.title}
                      </p>

                      <p className="mt-1 text-gray-500">
                        {task.description}
                      </p>
                    </td>

                    <td className="px-5 py-4 capitalize">
                      {task.priority}
                    </td>

                    <td className="px-5 py-4 capitalize">
                      {task.status.replace("-", " ")}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString()
                        : "No due date"}
                    </td>
                    <td className="px-5 py-4">
                    <div className="flex items-center gap-3">

                        <button
                        type="button"
                        onClick={() => handleEdit(task)}
                        className="cursor-pointer font-medium text-blue-600 hover:text-blue-800"
                        >
                        Edit
                        </button>

                        <button
                        type="button"
                        onClick={() => handleDelete(task._id)}
                        className="cursor-pointer font-medium text-red-600 hover:text-red-800"
                        >
                        Delete
                        </button>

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
