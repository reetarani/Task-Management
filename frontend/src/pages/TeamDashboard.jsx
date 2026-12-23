
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Users, CheckCircle2, Clock3, AlertCircle } from "lucide-react";
import { getTeamDashboard } from "../services/teamService";
import UserAvatar from "../components/UserAvatar";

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
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm text-slate-500">
            Loading team dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto mb-2 text-red-500" size={28} />
        <p className="text-sm font-medium text-red-600">{error}</p>
        <Link
          to={`/teams/${teamId}`}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-100"
        >
          <ArrowLeft size={16} />
          Back to Team
        </Link>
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
    {
      label: "Total Tasks",
      value: summary.totalTasks ?? 0,
      icon: Users,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      label: "Completed",
      value: summary.completedTasks ?? 0,
      icon: CheckCircle2,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Pending",
      value: summary.pendingTasks ?? 0,
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      label: "Overdue",
      value: summary.overdueTasks ?? 0,
      icon: AlertCircle,
      iconStyle: "bg-red-50 text-red-600",
    },
  ];

  const statusData = [
    {
      name: "To Do",
      value: summary.todoTasks ?? 0,
      color: "#94A3B8",
    },
    {
      name: "In Progress",
      value: summary.inProgressTasks ?? 0,
      color: "#F59E0B",
    },
    {
      name: "Completed",
      value: summary.completedTasks ?? 0,
      color: "#2563EB",
    },
  ];

  const priorityData = [
    { name: "High", tasks: priorityBreakdown.high ?? 0 },
    { name: "Medium", tasks: priorityBreakdown.medium ?? 0 },
    { name: "Low", tasks: priorityBreakdown.low ?? 0 },
  ];

  const hasStatusData = statusData.some((item) => item.value > 0);
  const hasPriorityData = priorityData.some((item) => item.tasks > 0);

  return (
    <div className="w-full space-y-6">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">
              {team.name || "Team"} Dashboard
            </h1>
          </div>

          <p className="text-sm text-slate-500">
            Team performance and task overview
          </p>
        </div>

        <Link
          to={`/teams/${teamId}`}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft size={17} />
          Back to Team
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {card.label}
                </p>

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconStyle}`}
                >
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-800">
                {card.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Task Completion Rate */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-800">
              Task Completion Rate
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Overall team task progress
            </p>
          </div>

          <span className="text-2xl font-bold text-blue-600">
            {completionRate}%
          </span>
        </div>

        <div
          className="h-3 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Task completion rate"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completionRate}
        >
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-500"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Task Status Chart */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-800">
              Task Status Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Distribution of team tasks by status
            </p>
          </div>

          {hasStatusData ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  innerRadius={55}
                  paddingAngle={3}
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
          ) : (
            <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">
              No task status data available.
            </div>
          )}
        </section>

        {/* Priority Chart */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-800">
              Priority Breakdown
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Tasks grouped by priority level
            </p>
          </div>

          {hasPriorityData ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={priorityData}
                margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />

                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#64748B", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Bar
                  dataKey="tasks"
                  name="Tasks"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                  barSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">
              No priority data available.
            </div>
          )}
        </section>
      </div>

      {/* Team Performance */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-800">
            Team Performance
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Task assignment and completion by team member
          </p>
        </div>

        {teamPerformance.length === 0 ? (
          <div className="p-10 text-center">
            <Users size={32} className="mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">
              No team performance data available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">Team Member</th>
                  <th className="px-5 py-4">Assigned</th>
                  <th className="px-5 py-4">Completed</th>
                  <th className="px-5 py-4">Pending</th>
                  <th className="px-5 py-4">Completion</th>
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
                      className="border-t border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <UserAvatar
                            user={{
                              name: member.name || "Unknown",
                              email: member.email || "",
                              profilePicture: member.profilePicture || "",
                            }}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {member.name || "Unknown"}
                            </p>
                            <p className="mt-1 truncate text-xs text-slate-500">
                              {member.email || ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {member.assignedTasks ?? 0}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-emerald-600">
                        {member.completedTasks ?? 0}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-amber-600">
                        {member.pendingTasks ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{
                                width: `${memberCompletion}%`,
                              }}
                            />
                          </div>

                          <span className="text-sm font-semibold text-slate-700">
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
      </section>
    </div>
  );
};

export default TeamDashboard;
