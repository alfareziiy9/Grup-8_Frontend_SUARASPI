import { apiClient } from "./apiClient";
import { swrCache } from "../utils/swrCache";

export const categoryService = {
  getAll: () => apiClient.get("/categories"),
  create: async (payload) => {
    const res = await apiClient.post("/categories", payload);
    swrCache.invalidateByPrefix("reports:meta");
    return res;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/categories/${id}`, payload);
    swrCache.invalidateByPrefix("reports:meta");
    return res;
  },
  remove: async (id) => {
    const res = await apiClient.delete(`/categories/${id}`);
    swrCache.invalidateByPrefix("reports:meta");
    return res;
  }
};
