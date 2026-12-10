
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import {
  getTeamTrash,
  restoreTeamTask,
  permanentlyDeleteTeamTask,
} from "../services/teamService";

const TeamTrash = () => {
  const { id } = useParams();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState(null);

  // Fetch deleted team tasks
  const fetchTrash = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTeamTrash(id);
      setTasks(data.tasks || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to load team trash"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
  }, [id]);

  // Restore task
  const handleRestore = async (taskId) => {
    try {
      setActionId(taskId);
      setError("");
      setMessage("");

      const data = await restoreTeamTask(id, taskId);

      setMessage(data.message || "Task restored successfully");

      await fetchTrash();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to restore task"
      );
    } finally {
      setActionId(null);
    }
  };

  // Permanently delete task
  const handlePermanentDelete = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure? This task will be permanently deleted and cannot be recovered."
    );

    if (!confirmed) return;

    try {
      setActionId(taskId);
      setError("");
      setMessage("");

      const data = await permanentlyDeleteTeamTask(id, taskId);

      setMessage(data.message || "Task permanently deleted");

      await fetchTrash();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to permanently delete task"
      );
    } finally {
      setActionId(null);
    }
  };

  if (loading) {
    return <p className="p-6">Loading team trash...</p>;
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <Link
          to={`/teams/${id}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Team
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-gray-800">
          Team Trash
        </h1>

        <p className="mt-1 text-gray-500">
          Restore deleted tasks or permanently remove them.
        </p>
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

      {/* Deleted tasks */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">

        <h2 className="mb-4 text-lg font-semibold">
          Deleted Tasks ({tasks.length})
        </h2>

        {tasks.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-gray-500">
              Your Team Trash is empty.
            </p>
          </div>
        ) : (
          <div className="space-y-4">

            {tasks.map((task) => (
              <div
                key={task._id}
                className="rounded-lg border p-4"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">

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
                      Deleted:{" "}
                      {task.deletedAt
                        ? new Date(task.deletedAt).toLocaleString()
                        : "Date unavailable"}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">

                    <button
                      type="button"
                      onClick={() => handleRestore(task._id)}
                      disabled={actionId === task._id}
                      className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700 hover:bg-green-100 disabled:opacity-50"
                    >
                      {actionId === task._id
                        ? "Processing..."
                        : "Restore"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handlePermanentDelete(task._id)
                      }
                      disabled={actionId === task._id}
                      className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Delete Permanently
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

export default TeamTrash;
