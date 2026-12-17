
import api from "./api";

// Fetch tasks for dashboard
export const getDashboardTasks = async () => {
    const response = await api.get("/tasks", {
        params: {
            page: 1,
            limit: 100,
            sortBy: "createdAt",
            order: "desc"
        }
    });

    return response.data;
};
// Create a new task
export const createTask = async (taskData) => {
    const response = await api.post("/tasks", taskData);

    return response.data;
};
// Update an existing task
export const updateTask = async (taskId, taskData) => {
    const response = await api.patch(`/tasks/${taskId}`, taskData);

    return response.data;
};
// Delete an existing task
export const deleteTask = async (taskId) => {
    const response = await api.delete(`/tasks/${taskId}`);

    return response.data;
};

// Get deleted tasks
export const getTrashTasks = async () => {
  const response = await api.get("/tasks/trash");
  return response.data;
};

// Restore deleted task
export const restoreTask = async (taskId) => {
  const response = await api.patch(
    `/tasks/${taskId}/restore`
  );
  return response.data;
};

// Permanently delete task
export const permanentlyDeleteTask = async (taskId) => {
  const response = await api.delete(
    `/tasks/${taskId}/permanent`
  );
  return response.data;
};

// Fetch combined personal + assigned team tasks for dashboard
export const getDashboardOverview = async () => {
    const response = await api.get("/dashboard/overview");
    return response.data;
};
