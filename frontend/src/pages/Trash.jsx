
import { useEffect, useState } from "react";

import {
  getTrashTasks,
  restoreTask,
  permanentlyDeleteTask
} from "../services/taskService";

import Loader from "../components/common/Loader";
import ErrorMessage from "../components/common/ErrorMessage";
import { RotateCcw, Trash2 } from "lucide-react";
function Trash() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const fetchTrashTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getTrashTasks();
      setTasks(response.tasks);
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Failed to load deleted tasks"
      );
    } finally {
      setLoading(false);
    }
  };
const handleRestore = async (taskId) => {
  try {
    setError("");
    setSuccess("");
    setActionLoading({ taskId, action: "restore" });

    await restoreTask(taskId);

    setTasks((prevTasks) =>
      prevTasks.filter((task) => task._id !== taskId)
    );

    setSuccess("Task restored successfully!");
  } catch (error) {
    setError(
      error.response?.data?.message || "Failed to restore task"
    );
  } finally {
    setActionLoading(null);
  }
};

const handlePermanentDelete = async (taskId) => {
  const confirmed = window.confirm(
    "Are you sure? This task will be permanently deleted."
  );

  if (!confirmed) return;

  try {
    setError("");
    setSuccess("");
    setActionLoading({ taskId, action: "delete" });

    await permanentlyDeleteTask(taskId);

    setTasks((prevTasks) =>
      prevTasks.filter((task) => task._id !== taskId)
    );

    setSuccess("Task permanently deleted!");
  } catch (error) {
    setError(
      error.response?.data?.message || "Failed to delete task"
    );
  } finally {
    setActionLoading(null);
  }
};
  useEffect(() => {
    fetchTrashTasks();
  }, []);

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Trash
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          View and manage your deleted tasks.
        </p>
      </div>

      {error && <ErrorMessage message={error} />}
      {success && (
      <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
        {success}
      </div>
    )}

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-gray-700">
            Trash is empty
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Deleted tasks will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
                key={task._id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
              <h2 className="font-semibold text-gray-800">
                {task.title}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {task.description || "No description"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {/* Status badge */}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    task.status === "completed"
                      ? "bg-green-100 text-green-700"
                      : task.status === "in-progress"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {task.status}
                </span>

                {/* Priority badge */}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    task.priority === "high"
                      ? "bg-red-100 text-red-700"
                      : task.priority === "medium"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {task.priority} priority
                </span>
              </div>

               <p className="mt-3 text-xs text-gray-400">
                  Deleted:{" "}
                  {task.deletedAt
                    ? new Date(task.deletedAt).toLocaleDateString()
                    : "Unknown"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionLoading !== null}
                  onClick={() => handleRestore(task._id)}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw size={16} />
                  {actionLoading?.taskId === task._id &&
                  actionLoading?.action === "restore"
                    ? "Restoring..."
                    : "Restore"}
                </button>

                <button
                  type="button"
                  disabled={actionLoading !== null}
                  onClick={() => handlePermanentDelete(task._id)}
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {actionLoading?.taskId === task._id &&
                  actionLoading?.action === "delete"
                    ? "Deleting..."
                    : "Delete Permanently"}
                </button>
                </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Trash;
