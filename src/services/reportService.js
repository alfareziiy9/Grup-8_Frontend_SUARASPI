import { apiClient } from "./apiClient";
import { swrCache } from "../utils/swrCache";

const buildQuery = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "Semua") {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
};

export const reportService = {
  getAll: (params = {}) => apiClient.get(`/reports${buildQuery(params)}`),
  getStats: (params = {}) => apiClient.get(`/reports/stats${buildQuery(params)}`),
  getById: (id) => apiClient.get(`/reports/${id}`),
  trackByCode: (code) => apiClient.get(`/reports/track/${encodeURIComponent(code.trim())}`),
  create: async (payload) => {
    const photos = Array.isArray(payload?.photos) ? payload.photos.filter((f) => f instanceof File) : [];
    let res;
    if (photos.length > 0) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, val]) => {
        if (key === "photos" || val === undefined || val === null) return;
        formData.append(key, typeof val === "boolean" ? String(val) : String(val));
      });
      photos.slice(0, 2).forEach((file) => formData.append("photos", file));
      res = await apiClient.post("/reports", formData, { timeoutMs: 30000 });
    } else {
      const cleanPayload = { ...payload };
      delete cleanPayload.photos;
      res = await apiClient.post("/reports", cleanPayload);
    }
    swrCache.invalidateByPrefix("reports:");
    return res;
  },
  update: async (id, payload) => {
    const res = await apiClient.put(`/reports/${id}`, payload);
    swrCache.invalidateByPrefix("reports:");
    return res;
  },
  upvote: async (id) => {
    const res = await apiClient.patch(`/reports/${id}/upvote`);
    swrCache.invalidateByPrefix("reports:");
    return res;
  },
  remove: async (id) => {
    const res = await apiClient.delete(`/reports/${id}`);
    swrCache.invalidateByPrefix("reports:");
    return res;
  },
  addResponse: async (id, payload) => {
    const afterPhotos = Array.isArray(payload?.after_photos)
      ? payload.after_photos.filter((f) => f instanceof File)
      : [];
    const hasAttachment = payload?.attachment instanceof File;
    let res;

    if (hasAttachment || afterPhotos.length > 0) {
      const formData = new FormData();
      formData.append("response", payload.response || "");
      if (payload.status) formData.append("status", payload.status);
      if (payload.assigned_party !== undefined) {
        formData.append("assigned_party", payload.assigned_party || "");
      }
      if (payload.is_final_decision !== undefined) {
        formData.append("is_final_decision", String(Boolean(payload.is_final_decision)));
      }
      if (hasAttachment) {
        formData.append("attachment", payload.attachment);
      }
      afterPhotos.slice(0, 2).forEach((file) => formData.append("after_photos", file));
      res = await apiClient.post(`/reports/${id}/responses`, formData, { timeoutMs: 30000 });
    } else {
      const cleanPayload = { ...payload };
      delete cleanPayload.after_photos;
      delete cleanPayload.attachment;
      res = await apiClient.post(`/reports/${id}/responses`, cleanPayload);
    }
    swrCache.invalidateByPrefix("reports:");
    return res;
  },
  getAttachmentUrlById: (reportId, responseId, download = false) =>
    apiClient.get(
      `/reports/${reportId}/responses/${responseId}/attachment-url${download ? "?download=true" : ""}`
    ),
  getAttachmentUrlByCode: (code, responseId, download = false) =>
    apiClient.get(
      `/reports/track/${encodeURIComponent(code.trim())}/responses/${responseId}/attachment-url${download ? "?download=true" : ""}`
    ),
  getPhotoUrlById: (reportId, photoId, download = false) =>
    apiClient.get(`/reports/${reportId}/photos/${photoId}/url${download ? "?download=true" : ""}`),
  getPhotoUrlByCode: (code, photoId, download = false) =>
    apiClient.get(
      `/reports/track/${encodeURIComponent(code.trim())}/photos/${photoId}/url${download ? "?download=true" : ""}`
    )
};
