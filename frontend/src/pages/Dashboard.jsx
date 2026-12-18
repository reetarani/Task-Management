import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getDashboardOverview,
  updateTask,
} from "../services/taskService";

import {
  getPersonalActivity,
  getTeamActivity,
} from "../services/activityService";

import {
  getMyTeams,
  updateTeamTask,
} from "../services/teamService";

import ActivityItem from "../components/ActivityItem";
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

const STATUS_COLORS = {
  todo: "#94A3B8",
  "in-progress": "#F59E0B",
  completed: "#10B981",
};

const formatDate = (date) => {
  if (!date) return "No due date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getPriorityStyle = (priority) => {
  switch (priority) {
    case "high":
      return "bg-rose-100 text-rose-700";
    case "medium":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-emerald-100 text-emerald-700";
  }
};

const getStatusStyle = (status) => {
  switch (status) {
    case "completed":
      return "bg-emerald-100 text-emerald-700";
    case "in-progress":
      return "bg-blue-100 text-blue-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [taskActionError, setTaskActionError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getDashboardOverview();

        if (!response.success) {
          throw new Error("Unable to load dashboard data");
        }

        if (isMounted) {
          setDashboard(response);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load dashboard data"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // Load personal and active-team activity
  useEffect(() => {
    let isMounted = true;

    const fetchActivities = async () => {
      try {
        setActivityLoading(true);

        const [personalResult, teamsResult] = await Promise.allSettled([
          getPersonalActivity({ page: 1, limit: 10 }),
          getMyTeams(),
        ]);

        const personalActivities =
          personalResult.status === "fulfilled"
            ? personalResult.value.activities || []
            : [];

        const teams =
          teamsResult.status === "fulfilled"
            ? teamsResult.value.teams || []
            : [];

        const activeTeams = teams.filter(
          (team) => team.isActive === true
        );

        const teamActivityResults = await Promise.allSettled(
          activeTeams.map((team) =>
            getTeamActivity(team._id, {
              page: 1,
              limit: 10,
            })
          )
        );

        const teamActivities = teamActivityResults.flatMap((result) =>
          result.status === "fulfilled"
            ? result.value.activities || []
            : []
        );

        const combinedActivities = [
          ...personalActivities,
          ...teamActivities,
        ];

        // Avoid duplicate activity records
        const uniqueActivities = Array.from(
          new Map(
            combinedActivities.map((activity) => [
              activity._id,
              activity,
            ])
          ).values()
        );

        uniqueActivities.sort(
          (a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        if (isMounted) {
          setActivities(uniqueActivities.slice(0, 10));
        }
      } catch (err) {
        console.error("Activity loading failed:", err);
      } finally {
        if (isMounted) {
          setActivityLoading(false);
        }
      }
    };

    fetchActivities();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm font-medium text-slate-500">
          Loading your TaskFlow dashboard...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-700">
        <p className="font-semibold">Dashboard loading failed</p>
        <p className="mt-1 text-sm">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  const summary = dashboard?.summary || {};
  const tasks = dashboard?.tasks || [];
  const todayTasks = dashboard?.todayTasks || [];
  const upcomingTasks = dashboard?.upcomingTasks || [];
  const priorityBreakdown = dashboard?.priorityBreakdown || {};

  const totalTasks = summary.totalTasks || 0;
  const completedTasks = summary.completedTasks || 0;
  const pendingTasks = summary.pendingTasks || 0;
  const inProgressTasks = summary.inProgressTasks || 0;
  const overdueTasks = summary.overdueTasks || 0;
  const completionRate = summary.completionRate || 0;
  // Filter personal and assigned team tasks
const filteredTasks = tasks.filter((task) => {
  const matchesSearch = (task.title || "")
    .toLowerCase()
    .includes(searchTerm.trim().toLowerCase());

  const matchesStatus =
    statusFilter === "all" || task.status === statusFilter;

  const matchesPriority =
    priorityFilter === "all" || task.priority === priorityFilter;

  return matchesSearch && matchesStatus && matchesPriority;
});

// Update task status using the correct API
const handleQuickStatusUpdate = async (task, newStatus) => {
  if (!task?._id || !newStatus || task.status === newStatus) {
    return;
  }

  try {
    setTaskActionError("");
    setUpdatingTaskId(task._id);

    if (task.taskType === "team") {
      const teamId =
        typeof task.team === "object"
          ? task.team?._id
          : task.team;

      if (!teamId) {
        throw new Error("Team information is missing for this task.");
      }

      await updateTeamTask(teamId, task._id, {
        status: newStatus,
      });
    } else {
      await updateTask(task._id, {
        status: newStatus,
      });
    }

    // Refresh dashboard from MongoDB-backed API
    const response = await getDashboardOverview();

    if (!response.success) {
      throw new Error("Task updated, but dashboard refresh failed.");
    }

    setDashboard(response);
  } catch (error) {
    console.error("Task status update failed:", error);

    setTaskActionError(
      error.response?.data?.message ||
        error.message ||
        "Unable to update task status."
    );
  } finally {
    setUpdatingTaskId(null);
  }
};
  const statusData = [
    {
      name: "To Do",
      value: summary.todoTasks || 0,
      color: STATUS_COLORS.todo,
    },
    {
      name: "In Progress",
      value: inProgressTasks,
      color: STATUS_COLORS["in-progress"],
    },
    {
      name: "Completed",
      value: completedTasks,
      color: STATUS_COLORS.completed,
    },
  ];

  const priorityData = [
    { name: "High", tasks: priorityBreakdown.high || 0 },
    { name: "Medium", tasks: priorityBreakdown.medium || 0 },
    { name: "Low", tasks: priorityBreakdown.low || 0 },
  ];

  const statistics = [
  {
    title: "Total Tasks",
    value: totalTasks,
    subtitle: "Personal + assigned team tasks",
    icon: "▤",
    color: "border-indigo-500",
    iconColor: "bg-indigo-100 text-indigo-600",
    cardBg: "from-indigo-50 to-white",
  },
  {
    title: "Completed",
    value: completedTasks,
    subtitle: "Successfully finished",
    icon: "✓",
    color: "border-emerald-500",
    iconColor: "bg-emerald-100 text-emerald-600",
    cardBg: "from-emerald-50 to-white",
  },
  {
    title: "To Do",
    value: pendingTasks,
    subtitle: "Waiting to start",
    icon: "◷",
    color: "border-amber-500",
    iconColor: "bg-amber-100 text-amber-600",
    cardBg: "from-amber-50 to-white",
  },
  {
    title: "In Progress",
    value: inProgressTasks,
    subtitle: "Currently working",
    icon: "↗",
    color: "border-blue-500",
    iconColor: "bg-blue-100 text-blue-600",
    cardBg: "from-blue-50 to-white",
  },
  {
    title: "Overdue",
    value: overdueTasks,
    subtitle: "Past due date",
    icon: "!",
    color: "border-rose-500",
    iconColor: "bg-rose-100 text-rose-600",
    cardBg: "from-rose-50 to-white",
  },
];

  const renderTaskCard = (task, index) => (
    <div
      key={task._id}
      className={`rounded-xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
        index % 3 === 0
          ? "border-indigo-100 bg-indigo-50/60"
          : index % 3 === 1
          ? "border-amber-100 bg-amber-50/60"
          : "border-emerald-100 bg-emerald-50/60"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-slate-800">
            {task.title}
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            {task.taskType === "team"
              ? task.team?.name || "Team task"
              : "Personal task"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getPriorityStyle(
            task.priority
          )}`}
        >
          {task.priority}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
            task.status
          )}`}
        >
          {task.status.replace("-", " ")}
        </span>

        <span className="text-xs text-slate-500">
          {formatDate(task.dueDate)}
        </span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/70 p-1 pb-10 sm:p-2 sm:pb-10">

      {/* Welcome Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-indigo-200">
              TASKFLOW WORKSPACE
            </p>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Your productivity at a glance
            </h1>

            <p className="mt-2 max-w-xl text-sm text-indigo-100">
              Manage your personal tasks and team assignments
              from one place.
            </p>

            <p className="mt-4 text-xs text-indigo-200">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/kanban")}
            className="w-fit rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-md transition hover:bg-indigo-50"
          >
            Open My Tasks →
          </button>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-white/5" />
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-800">
            Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your personal and assigned team task summary.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statistics.map((item) => {
            const gradients = {
              "Total Tasks":
                "linear-gradient(135deg, #DCE6FF 0%, #EEF2FF 60%, #FFFFFF 100%)",
              Completed:
                "linear-gradient(135deg, #D1FAE5 0%, #ECFDF5 60%, #FFFFFF 100%)",
              "To Do":
                "linear-gradient(135deg, #FDE7B0 0%, #FFFAE8 60%, #FFFFFF 100%)",
              "In Progress":
                "linear-gradient(135deg, #D9EAFE 0%, #EFF6FF 60%, #FFFFFF 100%)",
              Overdue:
                "linear-gradient(135deg, #FFDDE3 0%, #FFF1F2 60%, #FFFFFF 100%)",
            };

            return (
              <div
                key={item.title}
                style={{
                  background: gradients[item.title] || "#FFFFFF",
                }}
                className={`rounded-2xl border border-slate-200 border-l-4 ${item.color} p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-600">
                    {item.title}
                  </p>

                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl font-bold ${item.iconColor}`}
                  >
                    {item.icon}
                  </div>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-800">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {item.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </section>
      
      {/* All My Tasks */}
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">

        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              All My Tasks
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and manage your personal and assigned team tasks.
            </p>
          </div>

          <span className="w-fit rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
            {filteredTasks.length} of {tasks.length} tasks
          </span>
        </div>

        {/* Search and Filters */}
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

        </div>

        {taskActionError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {taskActionError}
          </div>
        )}

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="rounded-xl bg-slate-50 px-4 py-10 text-center">
            <p className="font-medium text-slate-600">
              No matching tasks found.
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/20 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">

                  <h3 className="truncate text-sm font-semibold text-slate-800">
                    {task.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2">

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                      {task.taskType === "team"
                        ? task.team?.name || "Team task"
                        : "Personal"}
                    </span>

                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityStyle(task.priority)}`}>
                      {task.priority}
                    </span>

                    <span className="text-xs text-slate-400">
                      Due: {formatDate(task.dueDate)}
                    </span>

                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">

                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(task.status)}`}>
                    {task.status.replace("-", " ")}
                  </span>

                  <select
                    aria-label={`Update status for ${task.title}`}
                    value={task.status}
                    disabled={updatingTaskId === task._id}
                    onChange={(e) =>
                      handleQuickStatusUpdate(task, e.target.value)
                    }
                    className="max-w-36 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs outline-none focus:border-indigo-500 disabled:cursor-wait disabled:opacity-50"
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>

                </div>
              </div>
            ))}
          </div>
        )}

      </section>

      {/* Today's Tasks, Upcoming Tasks and Activity Feed */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        <div className="space-y-5 xl:col-span-2">

          {/* Today's Tasks */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-800">
                  Today's Tasks
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Tasks scheduled for today
                </p>
              </div>

              <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
                {todayTasks.length} Tasks
              </span>
            </div>

            {todayTasks.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-8 text-center">
                <p className="text-sm text-slate-500">
                  No tasks scheduled for today.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {todayTasks.map(renderTaskCard)}
              </div>
            )}
          </div>

          {/* Upcoming Tasks */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-800">
                  Upcoming Tasks
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Your next scheduled deadlines
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/kanban")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                View All →
              </button>
            </div>

            {upcomingTasks.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-8 text-center">
                <p className="text-sm text-slate-500">
                  No upcoming tasks found.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingTasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-indigo-100 hover:bg-indigo-50/30"
                  >
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-slate-700">
                        {task.title}
                      </h4>

                      <p className="mt-1 text-xs text-slate-400">
                        {task.taskType === "team"
                          ? task.team?.name || "Team task"
                          : "Personal task"}
                        {" · "}
                        {formatDate(task.dueDate)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getPriorityStyle(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>

                      <span className="text-xs text-slate-500">
                        {task.status.replace("-", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Task Analytics */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-800">
                Task Status
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Distribution of your tasks
              </p>

              <div className="mt-4">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-800">
                Priority Breakdown
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Tasks grouped by priority
              </p>

              <div className="mt-4">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart
                    data={priorityData}
                    margin={{
                      top: 10,
                      right: 5,
                      left: -20,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2E8F0"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="tasks"
                      name="Tasks"
                      fill="#6366F1"
                      radius={[8, 8, 0, 0]}
                      barSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Completion Progress */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800">
                  Completion Progress
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Overall task completion
                </p>
              </div>

              <span className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-bold text-indigo-600">
                {completionRate}%
              </span>
            </div>

            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-700"
                style={{
                  width: `${Math.min(completionRate, 100)}%`,
                }}
              />
            </div>

            <div className="mt-3 flex justify-between text-xs text-slate-500">
              <span>
                {completedTasks} completed
              </span>
              <span>
                {totalTasks} total tasks
              </span>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <aside className="h-fit self-start rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-800">
                Activity Feed
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Recent personal and team updates
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
              {activities.length}
            </span>
          </div>

          {activityLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading activity...
            </p>
          ) : activities.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-10 text-center">
              <p className="text-sm text-slate-500">
                No recent activity yet.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activities.map((activity) => (
                <ActivityItem
                  key={activity._id}
                  activity={activity}
                  compact={true}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate("/activity-history")}
            className="mt-5 w-full rounded-xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
          >
            View Activity History →
          </button>
        </aside>
      </section>

    </div>
  );
}

export default Dashboard;
