
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getTeamDashboard } from "../services/teamService";

const TeamDashboard = () => {
  const { id: teamId } = useParams();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getTeamDashboard(teamId);
        setDashboard(response);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Failed to load team dashboard"
        );
      } finally {
        setLoading(false);
      }
    };

    if (teamId) {
      fetchDashboard();
    }
  }, [teamId]);

  if (loading) {
    return (
      <div className="p-6 text-center">
        Loading team dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-600">
        {error}
      </div>
    );
  }

  if (!dashboard) return null;

  const { team, summary, priorityBreakdown } = dashboard;

  const summaryCards = [
    { label: "Total Tasks", value: summary.totalTasks },
    { label: "Completed", value: summary.completedTasks },
    { label: "Pending", value: summary.pendingTasks },
    { label: "Overdue", value: summary.overdueTasks },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {team.name} Dashboard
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
              <p className="text-sm text-gray-500">
                {card.label}
              </p>
              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {card.value}
              </h2>
            </div>
          ))}
        </div>

        {/* Completion Rate */}
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">
              Task Completion Rate
            </h2>
            <span className="text-xl font-bold text-blue-600">
              {summary.completionRate}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${summary.completionRate}%` }}
            />
          </div>
        </div>

        {/* Task Status and Priority */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-semibold text-gray-800">
              Task Status
            </h2>

            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">To Do</span>
                <strong>{summary.todoTasks}</strong>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">In Progress</span>
                <strong>{summary.inProgressTasks}</strong>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Completed</span>
                <strong>{summary.completedTasks}</strong>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-semibold text-gray-800">
              Priority Breakdown
            </h2>

            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">High Priority</span>
                <strong>{priorityBreakdown.high}</strong>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Medium Priority</span>
                <strong>{priorityBreakdown.medium}</strong>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Low Priority</span>
                <strong>{priorityBreakdown.low}</strong>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default TeamDashboard;
