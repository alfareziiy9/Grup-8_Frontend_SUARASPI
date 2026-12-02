import { apiClient } from "./apiClient";

export const settingService = {
  getProfile: () => apiClient.get("/settings/profile"),
  updateProfile: (payload) => apiClient.put("/settings/profile", payload)
};
