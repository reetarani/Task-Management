import api from "./api";

export const getPersonalActivity = async () => {
  const response = await api.get("/activities/personal");
  return response.data;
};