import { apiClient } from "./apiClient";

const buildQuery = (params = {}) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "" && v !== "Semua") {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
};

export const activityService = {
  getAll: (params = {}) => apiClient.get(`/activities${buildQuery(params)}`),
  getById: (id) => apiClient.get(`/activities/${id}`),
  create: (payload) => apiClient.post("/activities", payload),
  update: (id, payload) => apiClient.put(`/activities/${id}`, payload),
  remove: (id) => apiClient.delete(`/activities/${id}`)
};
