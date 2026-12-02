/**
 * Membersihkan input teks di sisi klien sebelum dikirim ke server
 */
export const sanitizeInput = (value) => {
  if (typeof value !== "string") return "";
  return value.replace(/[<>]/g, "").trim();
};
