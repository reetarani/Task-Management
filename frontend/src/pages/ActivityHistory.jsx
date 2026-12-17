
import { useEffect, useState } from "react";
import {
  getPersonalActivity,
  getTeamActivity,
} from "../services/activityService";
import { getMyTeams } from "../services/teamService";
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
  useEffect(() => {
    const fetchTeams = async () => {
        try {
        const response = await getMyTeams();

        setTeams(response.teams || []);
        } catch (error) {
        console.error("Failed to fetch teams:", error);
        } finally {
        setTeamsLoading(false);
        }
    };

    fetchTeams();
    }, []);
 
  useEffect(() => {
    const fetchActivities = async () => {
        // Team tab requires a selected team
        if (activeTab === "team" && !selectedTeam) {
        setActivities([]);
        setTotalPages(0);
        setTotalActivities(0);
        setLoading(false);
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

        setActivities(response.activities || []);
        setTotalPages(response.totalPages || 0);
        setTotalActivities(response.totalActivities || 0);

        } catch (err) {
        console.error("Activity history error:", err);

        setError(
            err.response?.data?.message ||
            "Failed to load activity history."
        );
        } finally {
        setLoading(false);
        }
    };

  fetchActivities();
  }, [activeTab, selectedTeam, action, search, page]);


  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleActionChange = (value) => {
    setAction(value);
    setPage(1);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Activity History
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Track all your personal task activities.
        </p>
      </div>
      
    <div className="flex gap-3 border-b border-gray-200">
    <button
        onClick={() => {
        setActiveTab("personal");
        setPage(1);
        setSelectedTeam("");
        }}
        className={`px-4 py-3 text-sm font-medium border-b-2 ${
        activeTab === "personal"
            ? "border-blue-600 text-blue-600"
            : "border-transparent text-gray-500"
        }`}
    >
        Personal Activity
    </button>

    <button
        onClick={() => {
        setActiveTab("team");
        setPage(1);
        }}
        className={`px-4 py-3 text-sm font-medium border-b-2 ${
        activeTab === "team"
            ? "border-blue-600 text-blue-600"
            : "border-transparent text-gray-500"
        }`}
    >
        Team Activity
    </button>
    </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-col md:flex-row gap-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-1 gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search task title..."
              className="flex-1 min-w-0 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
            >
              Search
            </button>
          </form>

          <select
            value={action}
            onChange={(e) => handleActionChange(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setAction("");
              setPage(1);
            }}
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm"
          >
            Clear
          </button>
        </div>
        {activeTab === "team" && (
        <select
            value={selectedTeam}
            onChange={(e) => {
            setSelectedTeam(e.target.value);
            setPage(1);
            }}
            disabled={teamsLoading}
            className="border border-gray-300 rounded-lg px-4 py-2 text-sm"
        >
            <option value="">
            {teamsLoading ? "Loading teams..." : "Select Team"}
            </option>

            {teams.map((team) => (
            <option key={team._id} value={team._id}>
                {team.name}
            </option>
            ))}
        </select>
        )}
      </div>

      {/* Activity List */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-semibold text-gray-800">
            {activeTab === "personal"
                ? "Your Personal Activities"
                : "Team Activities"}
            </h2>

          <span className="text-sm text-gray-500">
            {totalActivities} records
          </span>
        </div>

        {loading ? (
          <p className="text-center py-8 text-gray-500">
            Loading activities...
          </p>
        ) : error ? (
          <p className="text-center py-8 text-red-600">
            {error}
          </p>
        ) : activities.length === 0 ? (
          <p className="text-center py-8 text-gray-500">
            No activities found.
          </p>
        ) : (
          <div className="space-y-5">
            {activities.map((activity) => {
              const config =
                actionConfig[activity.action] || {
                  label: "Updated",
                  icon: "•",
                  color: "bg-gray-100 text-gray-700",
                };

              return (
                <div
                  key={activity._id}
                  className="flex gap-3 border-b border-gray-100 pb-4 last:border-0"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 font-semibold">
                    {(activity.actor?.name || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-gray-800">
                        {activity.actor?.name || "You"}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
                      >
                        {config.icon} {config.label}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 mt-1">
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

        {/* Pagination */}
        {!loading && !error && totalPages > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-6 pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityHistory;
