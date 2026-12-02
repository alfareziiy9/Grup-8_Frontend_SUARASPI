import { apiClient } from "./apiClient";

export const authService = {
  // Warga (Nomor WA + Password; Signup + Nama Lengkap)
  loginWarga: ({ phone, password }) => apiClient.post("/auth/login", { phone, password }),
  registerWarga: ({ name, phone, password }) =>
    apiClient.post("/auth/register", { name, phone, password }),

  // Pengurus RT 2-Tahap (Email + Password -> Verifikasi PIN 6 Digit)
  loginAdminStep1: ({ email, password }) =>
    apiClient.post("/auth/admin/login", { email, password }),
  verifyAdminPin: ({ pin_token, pin }) =>
    apiClient.post("/auth/admin/verify-pin", { pin_token, pin }),
  changeAdminPin: ({ current_password, new_pin }) =>
    apiClient.put("/auth/admin/pin", { current_password, new_pin }),

  getProfile: () => apiClient.get("/auth/me")
};
