
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Search,
  Plus,
  ListTodo,
  CheckCircle2,
  Clock,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  Users,
  CalendarDays,
  Loader2,
} from "lucide-react";

import {
  getDashboardTasks,
  createTask,
  updateTask,
  deleteTask,
} from "../services/taskService";

import {
  getMyTeams,
  getTeamTasks,
  getTeamMembers,
  createTeamTask,
  updateTeamTask,
  deleteTeamTask,
} from "../services/teamService";

const emptyForm = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  assignedTo: [],
};

const getTeamId = (team) =>
  team?._id || team?.team?._id || team?.id || "";

const getTeamName = (team) =>
  team?.name || team?.team?.name || "Unnamed team";

const formatDate = (date) => {
  if (!date) return "No due date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const priorityStyles = {
  high: "bg-rose-100 text-rose-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-emerald-100 text-emerald-700",
};

const statusStyles = {
  todo: "bg-slate-100 text-slate-600",
  "in-progress": "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);

  const [selectedTeamId, setSelectedTeamId] = useState("");

  const [loading, setLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Automatically dismiss success notifications.
  useEffect(() => {
    if (!success) return undefined;

    const timer = setTimeout(() => {
      setSuccess("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [success]);

  const [editingTaskId, setEditingTaskId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const formSectionRef = useRef(null);
  const [formData, setFormData] = useState(emptyForm);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const isTeamTask = Boolean(selectedTeamId);
  // Fetch user's teams
  const fetchTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);

      const response = await getMyTeams();

      setTeams(Array.isArray(response.teams) ? response.teams : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to fetch teams"
      );
    } finally {
      setTeamsLoading(false);
    }
  }, []);

  // Fetch tasks for selected personal/team scope
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      if (selectedTeamId) {
        const response = await getTeamTasks(selectedTeamId);

        setTasks(Array.isArray(response.tasks) ? response.tasks : []);
      } else {
        const response = await getDashboardTasks();

        setTasks(Array.isArray(response.tasks) ? response.tasks : []);
      }
    } catch (err) {
      setTasks([]);

      setError(
        err.response?.data?.message || "Unable to fetch tasks"
      );
    } finally {
      setLoading(false);
    }
  }, [selectedTeamId]);

  // Fetch active team members
  const fetchMembers = useCallback(async (teamId) => {
    if (!teamId) {
      setMembers([]);
      return;
    }

    try {
      setMembersLoading(true);

      const response = await getTeamMembers(teamId);

      const activeMembers = (response.members || []).filter(
        (member) =>
          member.status === "active" && member.user?._id
      );

      setMembers(activeMembers);
    } catch (err) {
      setMembers([]);

      setError(
        err.response?.data?.message ||
          "Unable to fetch team members"
      );
    } finally {
      setMembersLoading(false);
    }
  }, []);
  useEffect(() => {
    if (showForm && formSectionRef.current) {
      formSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [showForm, editingTaskId]);
  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    fetchMembers(selectedTeamId);
  }, [selectedTeamId, fetchMembers]);

  // Reset form
  const resetForm = () => {
    setFormData(emptyForm);
    setEditingTaskId(null);
  };

  // Open create form
  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Handle form input
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Handle member selection
  const handleMemberChange = (userId) => {
    setFormData((previous) => ({
      ...previous,
      assignedTo: previous.assignedTo.includes(userId)
        ? previous.assignedTo.filter((id) => id !== userId)
        : [...previous.assignedTo, userId],
    }));
  };

  // Edit task
  const handleEdit = (task) => {
    const taskTeamId = task.team?._id || task.team || "";

    if ((taskTeamId || "") !== selectedTeamId) {
      setError("Please select the task's team before editing it.");
      return;
    }

    setEditingTaskId(task._id);

    setFormData({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "todo",
      priority: task.priority || "medium",

      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().slice(0, 10)
        : "",

      assignedTo: Array.isArray(task.assignedTo)
        ? task.assignedTo
            .map((member) =>
              typeof member === "object" ? member._id : member
            )
            .filter(Boolean)
        : [],
    });

    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Create or update task
  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: formData.title,
        description: formData.description,
        status: formData.status,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
      };

      if (selectedTeamId) {
        payload.assignedTo = formData.assignedTo;

        if (editingTaskId) {
          await updateTeamTask(
            selectedTeamId,
            editingTaskId,
            payload
          );

          setSuccess("Team task updated successfully!");
        } else {
          await createTeamTask(selectedTeamId, payload);

          setSuccess("Team task created successfully!");
        }
      } else if (editingTaskId) {
        await updateTask(editingTaskId, payload);

        setSuccess("Task updated successfully!");
      } else {
        await createTask(payload);

        setSuccess("Task created successfully!");
      }

      resetForm();
      setShowForm(false);

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save task"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete task
  const handleDelete = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      if (selectedTeamId) {
        await deleteTeamTask(selectedTeamId, taskId);

        setSuccess("Team task moved to trash successfully!");
      } else {
        await deleteTask(taskId);

        setSuccess("Task deleted successfully!");
      }

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete task"
      );
    }
  };

  // Change selected team
  const handleTeamFilterChange = (event) => {
    setSelectedTeamId(event.target.value);

    setShowForm(false);
    resetForm();

    setSearchTerm("");
    setStatusFilter("all");
    setPriorityFilter("all");

    setError("");
    setSuccess("");
  };

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        (task.title || "").toLowerCase().includes(search) ||
        (task.description || "").toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" ||
        task.priority === priorityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [tasks, searchTerm, statusFilter, priorityFilter]);

  // Summary values from fetched tasks
  const summary = useMemo(() => {
    return {
      total: tasks.length,

      completed: tasks.filter(
        (task) => task.status === "completed"
      ).length,

      inProgress: tasks.filter(
        (task) => task.status === "in-progress"
      ).length,

      todo: tasks.filter(
        (task) => task.status === "todo"
      ).length,
    };
  }, [tasks]);

  const selectedTeam = teams.find(
    (team) => getTeamId(team) === selectedTeamId
  );

  return (
    <div className="w-full min-w-0 space-y-6 pb-10">

      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            All Tasks
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Manage and track your personal and team tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="flex w-fit items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Task
        </button>
      </section>

      {/* Team Selector */}
      <section className="max-w-lg rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <label
          htmlFor="taskTeamFilter"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Show tasks for
        </label>

        <select
          id="taskTeamFilter"
          value={selectedTeamId}
          onChange={handleTeamFilterChange}
          disabled={teamsLoading}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        >
          <option value="">Personal Tasks</option>

          {teams
            .filter((team) => team.isActive === true)
            .map((team) => (
              <option key={getTeamId(team)} value={getTeamId(team)}>
                {getTeamName(team)}
              </option>
            ))}
        </select>

        {teamsLoading && (
          <p className="mt-2 text-xs text-slate-400">
            Loading teams...
          </p>
        )}
      </section>

      {/* Success notification */}
      {success && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-[100] flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-xl border border-emerald-200 bg-white px-5 py-4 text-sm font-semibold text-emerald-700 shadow-lg"
        >
          <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Create/Edit Form */}
      {showForm && (
      <section
        ref={formSectionRef}
        className="scroll-mt-24 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6"
      >
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {editingTaskId ? "Edit Task" : "Create New Task"}
              </h2>

              {isTeamTask && (
                <p className="mt-1 text-xs text-indigo-600">
                  {getTeamName(selectedTeam)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Task Title
              </label>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter task title"
                required
                maxLength={100}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter task description"
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Team Assignment */}
            {isTeamTask && (
              <div className="rounded-xl border border-slate-200 p-4">

                <h3 className="mb-3 text-sm font-semibold text-slate-700">
                  Assign Team Members
                </h3>

                {membersLoading ? (
                  <p className="text-sm text-slate-500">
                    Loading team members...
                  </p>
                ) : members.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No active team members available.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {members.map((member) => {
                      const user = member.user;

                      const displayName =
                        user.username ||
                        user.name ||
                        user.email ||
                        "Team member";

                      return (
                        <label
                          key={user._id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={formData.assignedTo.includes(user._id)}
                            onChange={() => handleMemberChange(user._id)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                          />

                          <span className="text-sm text-slate-700">
                            {displayName}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Priority
                </label>

                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Status
                </label>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Due Date
              </label>

              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || membersLoading}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingTaskId
                  ? "Update Task"
                  : "Save Task"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>

          </form>
        </section>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {[
          {
            title: "Total Tasks",
            value: summary.total,
            icon: ListTodo,
            gradient: "linear-gradient(135deg, #DCE6FF, #FFFFFF)",
            color: "text-indigo-600",
          },
          {
            title: "Completed",
            value: summary.completed,
            icon: CheckCircle2,
            gradient: "linear-gradient(135deg, #D1FAE5, #FFFFFF)",
            color: "text-emerald-600",
          },
          {
            title: "In Progress",
            value: summary.inProgress,
            icon: Clock,
            gradient: "linear-gradient(135deg, #D9EAFE, #FFFFFF)",
            color: "text-blue-600",
          },
          {
            title: "To Do",
            value: summary.todo,
            icon: AlertCircle,
            gradient: "linear-gradient(135deg, #FDE7B0, #FFFFFF)",
            color: "text-amber-600",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              style={{ background: item.gradient }}
              className="rounded-2xl border border-slate-200 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-600">
                  {item.title}
                </p>

                <Icon size={22} className={item.color} />
              </div>

              <p className="mt-4 text-3xl font-bold text-slate-800">
                {item.value}
              </p>
            </div>
          );
        })}

      </section>

      {/* Task List and Filters */}
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5 sm:p-6">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {isTeamTask ? "Team Tasks" : "Personal Tasks"}
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Search and filter your tasks.
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
              {filteredTasks.length} of {tasks.length} tasks
            </span>
          </div>

          {/* Search */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">

            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search tasks..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

          </div>

          {(searchTerm || statusFilter !== "all" || priorityFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
                setPriorityFilter("all");
              }}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Clear filters
            </button>
          )}

        </div>

        {/* Tasks */}
        <div className="p-4 sm:p-6">

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
              <Loader2 size={20} className="animate-spin" />
              Loading tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-12 text-center">
              <ListTodo
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />

              <p className="font-medium text-slate-600">
                No tasks found.
              </p>

              <p className="mt-1 text-sm text-slate-400">
                Create your first task to get started.
              </p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-12 text-center">
              <Search
                size={32}
                className="mx-auto mb-3 text-slate-300"
              />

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
                <article
                  key={task._id}
                  className="rounded-xl border border-slate-100 bg-white p-4 transition hover:border-indigo-200 hover:bg-indigo-50/20 hover:shadow-sm sm:p-5"
                >

                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

                    {/* Task Information */}
                    <div className="min-w-0 flex-1">

                      <h3 className="break-words text-sm font-bold text-slate-800 sm:text-base">
                        {task.title}
                      </h3>

                      {task.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">

                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                          {isTeamTask ? (
                            <span className="inline-flex items-center gap-1">
                              <Users size={12} />
                              {getTeamName(selectedTeam)}
                            </span>
                          ) : (
                            "Personal"
                          )}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                            priorityStyles[task.priority] ||
                            priorityStyles.medium
                          }`}
                        >
                          {task.priority || "medium"}
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <CalendarDays size={13} />
                          {formatDate(task.dueDate)}
                        </span>

                      </div>

                      {/* Assigned Members */}
                      {isTeamTask && (
                        <p className="mt-3 text-xs text-slate-500">
                          <span className="font-semibold">
                            Assigned to:{" "}
                          </span>

                          {Array.isArray(task.assignedTo) &&
                          task.assignedTo.length > 0
                            ? task.assignedTo
                                .map((person) =>
                                  typeof person === "object"
                                    ? person.username ||
                                      person.name ||
                                      person.email ||
                                      "Member"
                                    : "Member"
                                )
                                .join(", ")
                            : "Unassigned"}
                        </p>
                      )}

                    </div>

                    {/* Status and Actions */}
                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          statusStyles[task.status] ||
                          statusStyles.todo
                        }`}
                      >
                        {(task.status || "todo").replace("-", " ")}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleEdit(task)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(task._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>

                    </div>

                  </div>

                </article>
              ))}

            </div>
          )}

        </div>
      </section>

    </div>
  );
}

export default Tasks;
