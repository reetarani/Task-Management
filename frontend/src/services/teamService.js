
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