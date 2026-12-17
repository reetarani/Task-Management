
const actionConfig = {
  task_created: {
    label: "Created",
    icon: "✚",
    color: "bg-emerald-100 text-emerald-700",
  },
  task_updated: {
    label: "Updated",
    icon: "✎",
    color: "bg-blue-100 text-blue-700",
  },
  task_status_changed: {
    label: "Status Changed",
    icon: "↻",
    color: "bg-amber-100 text-amber-700",
  },
  task_assigned: {
    label: "Assigned",
    icon: "✓",
    color: "bg-violet-100 text-violet-700",
  },
  task_reassigned: {
    label: "Reassigned",
    icon: "⇄",
    color: "bg-indigo-100 text-indigo-700",
  },
  task_deleted: {
    label: "Moved to Trash",
    icon: "⌫",
    color: "bg-rose-100 text-rose-700",
  },
  task_restored: {
    label: "Restored",
    icon: "↶",
    color: "bg-teal-100 text-teal-700",
  },
  task_permanently_deleted: {
    label: "Permanently Deleted",
    icon: "×",
    color: "bg-red-100 text-red-700",
  },
};

const ActivityItem = ({ activity, compact = false }) => {
  const config = actionConfig[activity.action] || {
    label: "Updated",
    icon: "•",
    color: "bg-gray-100 text-gray-700",
  };

  const actorName = activity.actor?.name || "You";

  const fromAssignees = activity.assigneeNames?.from || [];
  const toAssignees = activity.assigneeNames?.to || [];

  const showAssignees =
    activity.action === "task_reassigned" &&
    activity.assigneeNames;

  const formattedDate = activity.createdAt
    ? new Date(activity.createdAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div
      className={`flex gap-3 sm:gap-4 transition-all duration-200 ${
        compact
          ? "rounded-xl p-3 hover:bg-indigo-50/60"
          : "rounded-xl border border-gray-100 bg-white p-4 hover:border-indigo-200 hover:shadow-md"
      }`}
    >
      {/* Actor Avatar */}
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-indigo-100 to-violet-200 text-indigo-700 flex items-center justify-center shrink-0 font-bold text-lg shadow-sm">
        {actorName.charAt(0).toUpperCase()}
      </div>

      {/* Activity Content */}
      <div className="flex-1 min-w-0">

        {/* Actor and Activity Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-sm text-gray-800">
            {actorName}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.color}`}
          >
            <span>{config.icon}</span>
            {config.label}
          </span>
        </div>

        {/* Task Title */}
        <p
          className={`text-sm text-gray-700 mt-2 ${
            compact ? "truncate" : "font-semibold"
          }`}
        >
          {activity.details?.title ||
            activity.task?.title ||
            "Task"}
        </p>

        {/* Previous and New Assignees */}
        {showAssignees && (
          <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 space-y-3">

            {/* Previous Assignees */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  ↓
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
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  ↑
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
        <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
          <span>◷</span>
          {formattedDate}
        </div>

      </div>
    </div>
  );
};

export default ActivityItem;
