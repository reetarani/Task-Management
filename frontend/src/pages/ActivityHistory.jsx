
import { useEffect, useState } from "react";
import {
  getPersonalActivity,
  getTeamActivity,
} from "../services/activityService";
import { getMyTeams } from "../services/teamService";

// Activity badge configuration
const actionConfig = {
  task_created: {
    label: "Created",
    icon: "✚",
    color: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
  task_updated: {
    label: "Updated",
    icon: "✎",
    color: "bg-blue-100 text-blue-700 border-blue-200",
  },
  task_status_changed: {
    label: "Status Changed",
    icon: "↻",
    color: "bg-amber-100 text-amber-700 border-amber-200",
  },
  task_assigned: {
    label: "Assigned",
    icon: "✓",
    color: "bg-violet-100 text-violet-700 border-violet-200",
  },
  task_reassigned: {
    label: "Reassigned",
    icon: "⇄",
    color: "bg-indigo-100 text-indigo-700 border-indigo-200",
  },
  task_deleted: {
    label: "Moved to Trash",
    icon: "⌫",
    color: "bg-rose-100 text-rose-700 border-rose-200",
  },
  task_restored: {
    label: "Restored",
    icon: "↶",
    color: "bg-teal-100 text-teal-700 border-teal-200",
  },
  task_permanently_deleted: {
    label: "Permanently Deleted",
    icon: "×",
    color: "bg-red-100 text-red-700 border-red-200",
  },
};

// Safely convert API values into displayable text
const getDisplayText = (value, fallback = "") => {
  if (value === null || value === undefined) {
    return fallback;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => getDisplayText(item))
      .filter(Boolean)
      .join(", ");
  }

  if (typeof value === "object") {
    if (value.name) return getDisplayText(value.name);
    if (value.title) return getDisplayText(value.title);
    if (value.email) return getDisplayText(value.email);
    if (value._id) return getDisplayText(value._id);

    if ("from" in value || "to" in value) {
      const from = getDisplayText(value.from, "Unassigned");
      const to = getDisplayText(value.to, "Unassigned");

      return `${from} → ${to}`;
    }

    return fallback;
  }

  return fallback;
};

// Format activity field names
const formatFieldName = (field) => {
  const labels = {
    title: "Title",
    description: "Description",
    status: "Status",
    priority: "Priority",
    dueDate: "Due Date",
    assignedTo: "Assignees",
    position: "Position",
  };

  if (labels[field]) return labels[field];

  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
};

// Render changes without passing objects directly to React
const ActivityChangeDetails = ({ details }) => {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    return null;
  }

  const excludedFields = [
    "title",
    "assignedTo",
    "assigneeNames",
  ];

  const changes = Object.entries(details).filter(([key, value]) => {
    return (
      !excludedFields.includes(key) &&
      value !== null &&
      value !== undefined
    );
  });

  if (changes.length === 0) return null;

  return (
    <div className="mt-3 space-y-2">
      {changes.map(([field, value]) => {
        const isChangeObject =
          value &&
          typeof value === "object" &&
          !Array.isArray(value) &&
          ("from" in value || "to" in value);

        if (isChangeObject) {
          const oldValue = getDisplayText(value.from, "Not set");
          const newValue = getDisplayText(value.to, "Not set");

          return (
            <div
              key={field}
              className="rounded-lg border border-blue-100 bg-blue-50/60 p-3"
            >
              <p className="text-xs font-semibold text-gray-600 mb-2">
                {formatFieldName(field)} changed
              </p>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-md bg-rose-100 px-2 py-1 text-rose-700">
                  {oldValue}
                </span>

                <span className="text-gray-400">→</span>

                <span className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-700">
                  {newValue}
                </span>
              </div>
            </div>
          );
        }

        const displayValue = getDisplayText(value);

        if (!displayValue) return null;

        return (
          <div
            key={field}
            className="text-sm text-gray-600"
          >
            <span className="font-semibold">
              {formatFieldName(field)}:
            </span>{" "}
            {displayValue}
          </div>
        );
      })}
    </div>
  );
};

const ActivityHistory = () => {
  const [activities, setActivities] = useState([]);
  const [action, setAction] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalActivities, setTotalActivities] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("personal");
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [teamsLoading, setTeamsLoading] = useState(true);

  // Fetch active teams
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const response = await getMyTeams();

        setTeams(
          Array.isArray(response?.teams) ? response.teams : []
        );
      } catch (err) {
        console.error("Failed to fetch teams:", err);
      } finally {
        setTeamsLoading(false);
      }
    };

    fetchTeams();
  }, []);

  // Fetch personal or team activities
  useEffect(() => {
    let isMounted = true;

    const fetchActivities = async () => {
      if (activeTab === "team" && !selectedTeam) {
        setActivities([]);
        setTotalPages(0);
        setTotalActivities(0);
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const params = {
          action: action || undefined,
          search: search || undefined,
          page,
          limit: 10,
        };

        const response =
          activeTab === "personal"
            ? await getPersonalActivity(params)
            : await getTeamActivity(selectedTeam, params);

        if (!isMounted) return;

        setActivities(
          Array.isArray(response?.activities)
            ? response.activities
            : []
        );

        setTotalPages(response?.totalPages || 0);
        setTotalActivities(response?.totalActivities || 0);
      } catch (err) {
        if (!isMounted) return;

        console.error("Activity history error:", err);

        setActivities([]);
        setTotalPages(0);
        setTotalActivities(0);

        setError(
          err.response?.data?.message ||
            "Failed to load activity history."
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchActivities();

    return () => {
      isMounted = false;
    };
  }, [activeTab, selectedTeam, action, search, page]);

  // Search handler
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  // Activity filter handler
  const handleActionChange = (value) => {
    setAction(value);
    setPage(1);
  };

  // Clear filters
  const handleClear = () => {
    setSearchInput("");
    setSearch("");
    setAction("");
    setPage(1);
  };

  // Format date
  const formatActivityDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="p-4 md:p-6 space-y-6 bg-gray-50 min-h-screen">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Activity History
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Track your personal and team activities in one place.
        </p>
      </div>

      {/* Activity Tabs */}
      <div className="flex gap-3 border-b border-gray-200">

        <button
          type="button"
          onClick={() => {
            setActiveTab("personal");
            setPage(1);
            setSelectedTeam("");
          }}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "personal"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          ◉ Personal Activity
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("team");
            setPage(1);
          }}
          className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "team"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          ♙ Team Activity
        </button>

      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">

        <div className="flex flex-col md:flex-row gap-3">

          <form
            onSubmit={handleSearch}
            className="flex flex-1 gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search task title..."
              className="flex-1 min-w-0 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />

            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
            >
              Search
            </button>
          </form>

          <select
            value={action}
            onChange={(e) => handleActionChange(e.target.value)}
            className="border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Activities</option>
            <option value="task_created">Created</option>
            <option value="task_updated">Updated</option>
            <option value="task_status_changed">Status Changed</option>
            <option value="task_assigned">Assigned</option>
            <option value="task_reassigned">Reassigned</option>
            <option value="task_deleted">Moved to Trash</option>
            <option value="task_restored">Restored</option>
            <option value="task_permanently_deleted">
              Permanently Deleted
            </option>
          </select>

          <button
            type="button"
            onClick={handleClear}
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            ✕ Clear
          </button>

        </div>

        {/* Team Selector */}
        {activeTab === "team" && (
          <div className="mt-4">

            <label className="block text-xs font-semibold text-gray-500 mb-2">
              SELECT TEAM
            </label>

            <select
              value={selectedTeam}
              onChange={(e) => {
                setSelectedTeam(e.target.value);
                setPage(1);
              }}
              disabled={teamsLoading}
              className="w-full sm:w-72 border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">
                {teamsLoading ? "Loading teams..." : "Select Team"}
              </option>

              {teams.map((team) => (
                <option key={team._id} value={team._id}>
                  {getDisplayText(team.name, "Unnamed Team")}
                </option>
              ))}
            </select>

          </div>
        )}

      </div>

      {/* Activity List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">

        {/* Activity Heading */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">

          <div>
            <h2 className="text-lg font-bold text-gray-800">
              {activeTab === "personal"
                ? "Your Personal Activities"
                : "Team Activities"}
            </h2>

            <p className="text-xs text-gray-500 mt-1">
              Recent updates and task history
            </p>
          </div>

          <span className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            {totalActivities} Records
          </span>

        </div>

        {/* Loading */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-3xl mb-3 animate-pulse">
              ◷
            </div>

            <p className="text-sm text-gray-500">
              Loading activities...
            </p>
          </div>

        ) : error ? (

          <div className="text-center py-10">
            <p className="text-rose-600 text-sm font-medium">
              {error}
            </p>
          </div>

        ) : activeTab === "team" && !selectedTeam ? (

          <div className="text-center py-12">
            <div className="text-4xl mb-3">♙</div>

            <p className="font-semibold text-gray-700">
              Select a team
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Choose a team to view its activity history.
            </p>
          </div>

        ) : activities.length === 0 ? (

          <div className="text-center py-12">
            <div className="text-4xl mb-3">◷</div>

            <p className="font-semibold text-gray-700">
              No activities found
            </p>

            <p className="text-sm text-gray-500 mt-1">
              Activities will appear here when tasks are updated.
            </p>
          </div>

        ) : (

          <div className="space-y-4">

            {activities.map((activity) => {
              const config =
                actionConfig[activity.action] || {
                  label: "Updated",
                  icon: "•",
                  color: "bg-gray-100 text-gray-700 border-gray-200",
                };

              const actorName = getDisplayText(
                activity.actor?.name,
                "You"
              );

              const fromAssignees = Array.isArray(
                activity.assigneeNames?.from
              )
                ? activity.assigneeNames.from
                    .map((item) => getDisplayText(item))
                    .filter(Boolean)
                : [];

              const toAssignees = Array.isArray(
                activity.assigneeNames?.to
              )
                ? activity.assigneeNames.to
                    .map((item) => getDisplayText(item))
                    .filter(Boolean)
                : [];

              const showAssignees =
                activity.action === "task_reassigned" &&
                activity.assigneeNames;

              const taskTitle = getDisplayText(
                activity.details?.title ||
                  activity.task?.title,
                "Task"
              );

              return (
                <div
                  key={activity._id}
                  className="group flex gap-3 sm:gap-4 border border-gray-100 rounded-xl p-4 hover:border-indigo-200 hover:shadow-md transition-all duration-200"
                >

                  {/* Actor Avatar */}
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-100 to-violet-200 text-indigo-700 flex items-center justify-center shrink-0 font-bold text-lg shadow-sm">
                    {actorName.charAt(0).toUpperCase()}
                  </div>

                  {/* Activity Content */}
                  <div className="flex-1 min-w-0">

                    {/* Actor and Badge */}
                    <div className="flex flex-wrap items-center gap-2">

                      <span className="font-bold text-sm text-gray-800">
                        {actorName}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border shadow-sm ${config.color}`}
                      >
                        <span className="text-sm">
                          {config.icon}
                        </span>

                        {config.label}
                      </span>

                    </div>

                    {/* Task Title */}
                    <p className="text-sm font-semibold text-gray-800 mt-3">
                      {taskTitle}
                    </p>

                    {/* General Task Update Details */}
                    <ActivityChangeDetails
                      details={activity.details}
                    />

                    {/* Assignment Details */}
                    {showAssignees && (
                      <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 space-y-3">

                        {/* Previous Assignees */}
                        <div>

                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center text-sm">
                              ♙
                            </span>

                            <span className="text-xs font-bold text-gray-700">
                              Previous Assignees
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 pl-9">

                            {fromAssignees.length > 0 ? (
                              fromAssignees.map((name, index) => (
                                <span
                                  key={`${name}-${index}`}
                                  className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold"
                                >
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-gray-500">
                                Unassigned
                              </span>
                            )}

                          </div>
                        </div>

                        <div className="border-t border-indigo-100" />

                        {/* New Assignees */}
                        <div>

                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm">
                              ♙
                            </span>

                            <span className="text-xs font-bold text-gray-700">
                              New Assignees
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 pl-9">

                            {toAssignees.length > 0 ? (
                              toAssignees.map((name, index) => (
                                <span
                                  key={`${name}-${index}`}
                                  className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                                >
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-gray-500">
                                Unassigned
                              </span>
                            )}

                          </div>
                        </div>

                      </div>
                    )}

                    {/* Date and Time */}
                    <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
                      <span>◷</span>
                      {formatActivityDate(activity.createdAt)}
                    </div>

                  </div>

                </div>
              );
            })}

          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalPages > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-6 pt-5 border-t border-gray-200">

            <p className="text-sm text-gray-500">
              Page{" "}
              <span className="font-semibold text-gray-800">
                {page}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-800">
                {totalPages}
              </span>
            </p>

            <div className="flex gap-2">

              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                ← Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="px-4 py-2 border border-indigo-200 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-100 transition-colors"
              >
                Next →
              </button>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ActivityHistory;
