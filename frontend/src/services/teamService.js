
import api from "./api";

// Create a new team
export const createTeam = async (teamData) => {
  const response = await api.post("/teams", teamData);
  return response.data;
};

// Get teams belonging to the logged-in user
export const getMyTeams = async () => {
  const response = await api.get("/teams");
  return response.data;
};

// Invite a registered user
export const inviteTeamMember = async (teamId, email) => {
  const response = await api.post(`/teams/${teamId}/members`, {
    email
  });
  return response.data;
};

// Resend team invitation
export const resendTeamInvitation = async (teamId, memberId) => {
  const response = await api.post(
    `/teams/${teamId}/members/${memberId}/resend`
  );

  return response.data;
};

// Get team members
export const getTeamMembers = async (teamId) => {
  const response = await api.get(`/teams/${teamId}/members`);
  return response.data;
};

// Accept team invitation
export const acceptTeamInvitation = async (teamId) => {
  const response = await api.patch(
    `/teams/${teamId}/members/accept`
  );
  return response.data;
};
// Get pending invitations for logged-in user
export const getPendingInvitations = async () => {
  const response = await api.get("/teams/invitations/pending");
  return response.data;
};


export const createTeamTask = async (teamId, taskData) => {
  const response = await api.post(`/teams/${teamId}/tasks`, taskData);
  return response.data;
};

export const getTeamTasks = async (teamId) => {
  const response = await api.get(`/teams/${teamId}/tasks`);
  return response.data;
};

export const updateTeamTask = async (teamId, taskId, taskData) => {
  const response = await api.patch(
    `/teams/${teamId}/tasks/${taskId}`,
    taskData
  );
  return response.data;
};

export const deleteTeamTask = async (teamId, taskId) => {
  const response = await api.delete(`/teams/${teamId}/tasks/${taskId}`);
  return response.data;
};

export const getTeamTrash = async (teamId) => {
  const response = await api.get(`/teams/${teamId}/tasks/trash`);
  return response.data;
};

export const restoreTeamTask = async (teamId, taskId) => {
  const response = await api.patch(
    `/teams/${teamId}/tasks/${taskId}/restore`
  );
  return response.data;
};

export const permanentlyDeleteTeamTask = async (teamId, taskId) => {
  const response = await api.delete(
    `/teams/${teamId}/tasks/${taskId}/permanent`
  );
  return response.data;
};
export const updateTeamMemberRole = async (teamId, memberId, role) => {
  const response = await api.patch(
    `/teams/${teamId}/members/${memberId}/role`,
    { role }
  );

  return response.data;
};

export const removeTeamMember = async (teamId, memberId) => {
  const response = await api.delete(
    `/teams/${teamId}/members/${memberId}`
  );

  return response.data;
};

export const getTaskActivity = async (teamId, taskId) => {
  const response = await api.get(
    `/activities/teams/${teamId}/tasks/${taskId}`
  );

  return response.data;
};
export const getTeamDashboard = async (teamId) => {
  const response = await api.get(`/dashboard/teams/${teamId}`);
  return response.data;
};