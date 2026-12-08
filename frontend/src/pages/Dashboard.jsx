
import { useEffect, useState } from "react";
import { getDashboardTasks } from "../services/taskService";

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard tasks
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getDashboardTasks();

        setTasks(response.tasks);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // Calculate task statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "todo"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "in-progress"
  ).length;

  const statistics = [
    {
      title: "Total Tasks",
      count: totalTasks,
      color: "bg-blue-100 text-blue-700"
    },
    {
      title: "Completed",
      count: completedTasks,
      color: "bg-green-100 text-green-700"
    },
    {
      title: "Pending",
      count: pendingTasks,
      color: "bg-yellow-100 text-yellow-700"
    },
    {
      title: "In Progress",
      count: inProgressTasks,
      color: "bg-purple-100 text-purple-700"
    }
  ];

  if (loading) {
    return <p className="text-gray-600">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div className="space-y-6">

      {/* Dashboard Heading */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800">
          Dashboard Overview
        </h2>

        <p className="mt-1 text-gray-500">
          Track and manage your tasks from one place.
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((item) => (
          <div
            key={item.title}
            className="rounded-xl bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-gray-500">
              {item.title}
            </p>

            <p className={`mt-3 inline-flex rounded-lg px-4 py-2 text-2xl font-bold ${item.color}`}>
              {item.count}
            </p>
          </div>
        ))}

      </div>

      {/* Recent Tasks */}
      <div className="rounded-xl bg-white p-5 shadow-sm">

        <h3 className="mb-4 text-lg font-semibold text-gray-800">
          Recent Tasks
        </h3>

        {tasks.length === 0 ? (
          <p className="py-6 text-center text-gray-500">
            No tasks found. Start by creating your first task.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">

              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-3 pr-4">Task</th>
                  <th className="py-3 pr-4">Priority</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Due Date</th>
                </tr>
              </thead>

              <tbody>
                {tasks.slice(0, 5).map((task) => (
                  <tr key={task._id} className="border-b last:border-0">

                    <td className="py-3 pr-4 font-medium text-gray-800">
                      {task.title}
                    </td>

                    <td className="py-3 pr-4 capitalize">
                      {task.priority}
                    </td>

                    <td className="py-3 pr-4 capitalize">
                      {task.status.replace("-", " ")}
                    </td>

                    <td className="py-3 text-gray-500">
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString()
                        : "No due date"}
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

export default Dashboard;
