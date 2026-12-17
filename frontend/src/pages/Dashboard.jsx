
import { useEffect, useState } from "react";
import { getDashboardTasks } from "../services/taskService";
import { getPersonalActivity } from "../services/activityService";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const navigate = useNavigate();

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
useEffect(() => {
  const fetchActivities = async () => {
    try {
      const response = await getPersonalActivity();
      setActivities(response.activities || []);
    } catch (error) {
      console.error("Failed to fetch recent activity:", error);
    } finally {
      setActivityLoading(false);
    }
  };

  fetchActivities();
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
  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      new Date(task.dueDate) < new Date() &&
      task.status !== "completed"
  ).length;

  const completionRate =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);
  const statusData = [
  { name: "To Do", value: pendingTasks, color: "#94A3B8" },
  { name: "In Progress", value: inProgressTasks, color: "#F59E0B" },
  { name: "Completed", value: completedTasks, color: "#22C55E" },
];

  const priorityData = [
    {
      name: "High",
      tasks: tasks.filter((task) => task.priority === "high").length,
    },
    {
      name: "Medium",
      tasks: tasks.filter((task) => task.priority === "medium").length,
    },
    {
      name: "Low",
      tasks: tasks.filter((task) => task.priority === "low").length,
    },
  ];
  const upcomingTasks = tasks
  .filter((task) => {
    if (!task.dueDate || task.isDeleted || task.status === "completed") {
      return false;
    }

    return true;
  })
  .sort(
    (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
  )
  .slice(0, 5);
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
    },
    {
      title: "Overdue",
      count: overdueTasks,
      color: "bg-red-100 text-red-700"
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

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
      {/* Completion Rate */}
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-3 flex justify-between">
          <h3 className="font-semibold text-gray-800">
            Task Completion Rate
          </h3>
          <span className="font-bold text-blue-600">
            {completionRate}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>
      {/* Task Status and Priority Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Task Status Pie Chart */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-5 font-semibold text-gray-800">
            Task Status Overview
          </h3>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Priority Bar Chart */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-5 font-semibold text-gray-800">
            Priority Breakdown
          </h3>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={priorityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="tasks"
                name="Tasks"
                fill="#6366F1"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>
      {/* Upcoming Deadlines */}
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-800">
          Upcoming Deadlines
        </h3>

        {upcomingTasks.length === 0 ? (
          <p className="py-5 text-center text-gray-500">
            No upcoming deadlines found.
          </p>
        ) : (
          <div className="space-y-3">
            {upcomingTasks.map((task) => {
              const dueDate = new Date(task.dueDate);
              const today = new Date();

              today.setHours(0, 0, 0, 0);

              const deadline = new Date(dueDate);
              deadline.setHours(0, 0, 0, 0);

              const daysRemaining = Math.ceil(
                (deadline - today) / (1000 * 60 * 60 * 24)
              );

              const isOverdue = daysRemaining < 0;
              const isDueToday = daysRemaining === 0;

              return (
                <div
                  key={task._id}
                  className="flex flex-col justify-between gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <h4 className="font-medium text-gray-800">
                      {task.title}
                    </h4>

                    <p className="mt-1 text-sm text-gray-500">
                      Due: {dueDate.toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium capitalize text-purple-700">
                      {task.priority}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        isOverdue
                          ? "bg-red-100 text-red-700"
                          : isDueToday
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {isOverdue
                        ? `${Math.abs(daysRemaining)} days overdue`
                        : isDueToday
                        ? "Due today"
                        : `${daysRemaining} days left`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
      
      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">        
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            Recent Activity
          </h2>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              Latest {activities.length} updates
            </span>

            <button
              type="button"
              onClick={() => navigate("/activity-history")}
              className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              View All →
            </button>
          </div>
        </div>
        {activityLoading ? (
          <p className="text-sm text-gray-500">Loading activity...</p>
        ) : activities.length === 0 ? (
          <p className="text-sm text-gray-500">
            No recent activity yet.
          </p>
        ) : (
          <div className="space-y-5">
            {activities.map((activity) => {
              const actionConfig = {
                task_created: {
                  label: "Created",
                  icon: "＋",
                  color: "bg-green-100 text-green-700",
                },
                task_updated: {
                  label: "Updated",
                  icon: "✎",
                  color: "bg-blue-100 text-blue-700",
                },
                task_status_changed: {
                  label: "Status changed",
                  icon: "↻",
                  color: "bg-amber-100 text-amber-700",
                },
                task_assigned: {
                  label: "Assigned",
                  icon: "✓",
                  color: "bg-purple-100 text-purple-700",
                },
                task_reassigned: {
                  label: "Reassigned",
                  icon: "⇄",
                  color: "bg-indigo-100 text-indigo-700",
                },
                task_deleted: {
                  label: "Moved to trash",
                  icon: "⌫",
                  color: "bg-red-100 text-red-700",
                },
                task_restored: {
                  label: "Restored",
                  icon: "↶",
                  color: "bg-teal-100 text-teal-700",
                },
                task_permanently_deleted: {
                  label: "Permanently deleted",
                  icon: "×",
                  color: "bg-red-100 text-red-700",
                },
              };

              const config = actionConfig[activity.action] || {
                label: "Updated",
                icon: "•",
                color: "bg-gray-100 text-gray-700",
              };

              return (
                <div key={activity._id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 font-semibold">
                    {(activity.actor?.name || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm text-gray-700">
                        <span className="font-semibold">
                          {activity.actor?.name || "You"}
                        </span>
                      </p>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
                      >
                        <span>{config.icon}</span>
                        {config.label}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 mt-1 truncate">
                      {activity.details?.title ||
                        activity.task?.title ||
                        "Task"}
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(activity.createdAt).toLocaleString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


    </div>
  );
}

export default Dashboard;
