import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getTeamDashboard } from "../services/teamService";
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

const TeamDashboard = () => {
  const { id: teamId } = useParams();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getTeamDashboard(teamId);

        if (isMounted) {
          setDashboard(response);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              "Failed to load team dashboard"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (teamId) {
      fetchDashboard();
    } else {
      setError("Team ID is missing.");
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [teamId]);

  if (loading) {
    return (
      <div className="p-6 text-center text-sm text-gray-500">
        Loading team dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600">
        {error}
      </div>
    );
  }

  if (!dashboard) return null;

  const team = dashboard.team || {};
  const summary = dashboard.summary || {};
  const priorityBreakdown = dashboard.priorityBreakdown || {};
  const teamPerformance = Array.isArray(dashboard.teamPerformance)
    ? dashboard.teamPerformance
    : [];

  const completionRate = Math.min(
    100,
    Math.max(0, Number(summary.completionRate) || 0)
  );

  const summaryCards = [
    { label: "Total Tasks", value: summary.totalTasks ?? 0 },
    { label: "Completed", value: summary.completedTasks ?? 0 },
    { label: "Pending", value: summary.pendingTasks ?? 0 },
    { label: "Overdue", value: summary.overdueTasks ?? 0 },
  ];

  const statusData = [
    { name: "To Do", value: summary.todoTasks ?? 0, color: "#94A3B8" },
    {
      name: "In Progress",
      value: summary.inProgressTasks ?? 0,
      color: "#F59E0B",
    },
    {
      name: "Completed",
      value: summary.completedTasks ?? 0,
      color: "#22C55E",
    },
  ];

  const priorityData = [
    { name: "High", tasks: priorityBreakdown.high ?? 0 },
    { name: "Medium", tasks: priorityBreakdown.medium ?? 0 },
    { name: "Low", tasks: priorityBreakdown.low ?? 0 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {team.name || "Team"} Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Team performance and task overview
            </p>
          </div>

          <Link
            to={`/teams/${teamId}`}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Back to Team
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-gray-500">{card.label}</p>
              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {card.value}
              </h2>
            </div>
          ))}
        </div>

        {/* Completion Rate */}
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-gray-800">
              Task Completion Rate
            </h2>
            <span className="text-xl font-bold text-blue-600">
              {completionRate}%
            </span>
          </div>

          <div
            className="h-3 overflow-hidden rounded-full bg-gray-200"
            role="progressbar"
            aria-label="Task completion rate"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completionRate}
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Charts: Task Status and Priority */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Task Status Pie Chart */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-semibold text-gray-800">
              Task Status Overview
            </h2>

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
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-semibold text-gray-800">
              Priority Breakdown
            </h2>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={priorityData}
                margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
              >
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

        {/* Team Performance */}
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-800">
            Team Performance
          </h2>

          {teamPerformance.length === 0 ? (
            <p className="text-sm text-gray-500">
              No team performance data available.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b bg-gray-50 text-sm text-gray-600">
                    <th className="p-3">Team Member</th>
                    <th className="p-3">Assigned</th>
                    <th className="p-3">Completed</th>
                    <th className="p-3">Pending</th>
                    <th className="p-3">Completion</th>
                  </tr>
                </thead>

                <tbody>
                  {teamPerformance.map((member) => {
                    const memberCompletion = Math.min(
                      100,
                      Math.max(0, Number(member.completionRate) || 0)
                    );

                    return (
                      <tr
                        key={member.userId}
                        className="border-b last:border-0 hover:bg-gray-50"
                      >
                        <td className="p-3">
                          <p className="font-medium text-gray-800">
                            {member.name || "Unknown"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {member.email || ""}
                          </p>
                        </td>

                        <td className="p-3 font-medium">
                          {member.assignedTasks ?? 0}
                        </td>

                        <td className="p-3 font-medium text-green-600">
                          {member.completedTasks ?? 0}
                        </td>

                        <td className="p-3 font-medium text-orange-600">
                          {member.pendingTasks ?? 0}
                        </td>

                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-200">
                              <div
                                className="h-full rounded-full bg-blue-600"
                                style={{
                                  width: `${memberCompletion}%`,
                                }}
                              />
                            </div>

                            <span className="text-sm font-medium text-gray-700">
                              {memberCompletion}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamDashboard;
