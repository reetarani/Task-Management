
import api from "./api";

export const getPersonalActivity = async (params = {}) => {
  const response = await api.get("/activities/personal", {
    params,
  });

  return response.data;
};
export const getTeamActivity = async (teamId, params = {}) => {
  const response = await api.get(`/activities/teams/${teamId}`, {
    params,
  });

  return response.data;
};
