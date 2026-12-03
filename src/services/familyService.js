import { apiClient, API_BASE_URL, getStoredToken } from "./apiClient";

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

export const familyService = {
  // Warga (self-service KK sendiri)
  getMyFamily: () => apiClient.get("/families/my"),
  revealMyFamily: () => apiClient.post("/families/my/reveal"),
  submitChangeRequest: (payload) => apiClient.post("/families/my/requests", payload),

  // Pengurus RT (RBAC)
  getAll: (params = {}) => apiClient.get(`/families${buildQuery(params)}`),
  getById: (id) => apiClient.get(`/families/${id}`),
  revealFamily: (id) => apiClient.post(`/families/${id}/reveal`),
  create: (payload) => apiClient.post("/families", payload),
  update: (id, payload) => apiClient.put(`/families/${id}`, payload),
  remove: (id) => apiClient.delete(`/families/${id}`),
  addMember: (familyId, payload) => apiClient.post(`/families/${familyId}/members`, payload),
  updateMember: (familyId, memberId, payload) =>
    apiClient.put(`/families/${familyId}/members/${memberId}`, payload),
  updateMemberPermission: (familyId, memberId, can_manage_family) =>
    apiClient.patch(`/families/${familyId}/members/${memberId}/permission`, {
      can_manage_family
    }),
  removeMember: (familyId, memberId) =>
    apiClient.delete(`/families/${familyId}/members/${memberId}`),
  linkUser: (familyId, identifier, member_id = null) =>
    apiClient.post(`/families/${familyId}/link-user`, { identifier, member_id }),

  // Verifikasi pengajuan warga
  getAllRequests: (params = {}) => apiClient.get(`/families/requests/all${buildQuery(params)}`),
  reviewRequest: (requestId, payload) =>
    apiClient.patch(`/families/requests/${requestId}/review`, payload),

  // Log Aktivitas Akses & Perubahan Data KK
  getAuditLogs: (params = {}) => apiClient.get(`/families/audit-logs${buildQuery(params)}`),

  // Impor Massal CSV/Excel Data KK
  downloadImportTemplate: async (format = "xlsx") => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/families/import/template?format=${encodeURIComponent(format)}`, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (res.status === 401 && token) {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    if (!res.ok) {
      let msg = `Gagal mengunduh template (${res.status})`;
      try {
        const errJson = await res.json();
        if (errJson?.message) msg = errJson.message;
      } catch {
        // ignore non-json
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = format === "csv" ? "template-impor-data-kk-rt.csv" : "template-impor-data-kk-rt.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  previewImport: (file, updateExisting = false) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("update_existing", String(Boolean(updateExisting)));
    return apiClient.post("/families/import/preview", formData, { timeoutMs: 30000 });
  },

  commitImport: (file, updateExisting = false) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("update_existing", String(Boolean(updateExisting)));
    return apiClient.post("/families/import/commit", formData, { timeoutMs: 60000 });
  }
};
