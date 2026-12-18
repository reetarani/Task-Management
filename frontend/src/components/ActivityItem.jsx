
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

// Convert values safely to displayable text
const getDisplayText = (value, fallback = "") => {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => getDisplayText(item))
      .filter(Boolean)
      .join(", ");
  }

  if (value && typeof value === "object") {
    // Prevent rendering objects such as { from, to } directly.
    if (value.name) return getDisplayText(value.name);
    if (value.title) return getDisplayText(value.title);
    if (value.email) return getDisplayText(value.email);

    return fallback;
  }

  return fallback;
};

const getAssigneeList = (value) => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => getDisplayText(item))
    .filter(Boolean);
};

const ActivityItem = ({ activity, compact = false }) => {
  const config = actionConfig[activity?.action] || {
    label: "Updated",
    icon: "•",
    color: "bg-gray-100 text-gray-700",
  };

  const actorName = getDisplayText(activity?.actor?.name, "You");

  const details = activity?.details || {};

  const assigneeNames = activity?.assigneeNames || {};

  const fromAssignees = getAssigneeList(assigneeNames.from);
  const toAssignees = getAssigneeList(assigneeNames.to);

  const showAssignees =
    activity?.action === "task_reassigned" &&
    activity?.assigneeNames;

  const taskTitle =
    getDisplayText(details.title) ||
    getDisplayText(activity?.task?.title) ||
    "Task";

  const formattedDate = activity?.createdAt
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
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-violet-200 text-lg font-bold text-indigo-700 shadow-sm sm:h-11 sm:w-11">
        {actorName.charAt(0).toUpperCase()}
      </div>

      {/* Activity Content */}
      <div className="min-w-0 flex-1">

        {/* Actor and Activity Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-gray-800">
            {actorName}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.color}`}
          >
            <span>{config.icon}</span>
            {config.label}
          </span>
        </div>

        {/* Task Title */}
        <p
          className={`mt-2 text-sm text-gray-700 ${
            compact ? "truncate" : "font-semibold"
          }`}
        >
          {taskTitle}
        </p>

        {/* Previous and New Assignees */}
        {showAssignees && (
          <div className="mt-3 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">

            {/* Previous Assignees */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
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
                      className="rounded-full border border-amber-200 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800"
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
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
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
                      className="rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800"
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
        <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
          <span>◷</span>
          {formattedDate}
        </div>
      </div>
    </div>
  );
};

export default ActivityItem;
