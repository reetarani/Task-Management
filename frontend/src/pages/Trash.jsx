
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
    await restoreTask(taskId);
    await fetchTrashTasks();
  } catch (error) {
    setError(
      error.response?.data?.message || "Failed to restore task"
    );
  }
};

const handlePermanentDelete = async (taskId) => {
  const confirmed = window.confirm(
    "Are you sure? This task will be permanently deleted."
  );

  if (!confirmed) return;

  try {
    await permanentlyDeleteTask(taskId);
    await fetchTrashTasks();
  } catch (error) {
    setError(
      error.response?.data?.message || "Failed to delete task"
    );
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
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <h2 className="font-semibold text-gray-800">
                {task.title}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {task.description || "No description"}
              </p>

              <p className="mt-2 text-xs text-gray-400">
                Deleted:{" "}
                {task.deletedAt
                  ? new Date(task.deletedAt).toLocaleDateString()
                  : "Unknown"}
              </p>
              <div className="mt-4 flex gap-3">
                <button
                    type="button"
                    onClick={() => handleRestore(task._id)}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                >
                    <RotateCcw size={16} />
                    Restore
                </button>

                <button
                    type="button"
                    onClick={() => handlePermanentDelete(task._id)}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
                >
                    <Trash2 size={16} />
                    Delete Permanently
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
