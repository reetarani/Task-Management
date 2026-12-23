
import UserAvatar from "./UserAvatar";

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

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const ActivityItem = ({ activity, compact = false }) => {
  if (!activity) return null;

  const actor = activity.actor || {};
  const config = actionConfig[activity.action] || {
    label: "Activity",
    icon: "•",
    color: "bg-slate-100 text-slate-700",
  };

  const taskTitle =
    activity.task?.title ||
    activity.details?.title ||
    "Untitled task";

  return (
    <div className="flex gap-3 py-4">
      <UserAvatar
        user={{
          name: actor.name || "User",
          profilePicture: actor.profilePicture || "",
        }}
        size={compact ? "lg" : "md"}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-800">
            {actor.name || "Unknown user"}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${config.color}`}
          >
            {config.icon} {config.label}
          </span>
        </div>

        <p className="mt-3 truncate text-sm font-medium text-slate-700">
          {taskTitle}
        </p>

        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-100">
          {activity.actor?.profilePicture ? (
            <img
              src={activity.actor.profilePicture}
              alt={activity.actor.name || "User"}
              className="h-full w-full rounded-full object-cover"
              onError={() => console.error("Profile image failed to load")}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-indigo-100 font-bold text-indigo-700">
              {(activity.actor?.name || "U").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          ◷ {formatDate(activity.createdAt)}
        </p>
      </div>
    </div>
  );
};

export default ActivityItem;
