import { API_BASE_URL, getStoredToken } from "./apiClient";

/**
 * Mengunduh berkas biner (docx/pdf) dari endpoint ber-auth lalu menyimpannya di perangkat.
 * Melempar Error berpesan Bahasa Indonesia bila gagal; 401 memicu modal sesi berakhir.
 */
export async function downloadFile(path, fallbackName) {
  const token = getStoredToken();
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
  } catch {
    throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internet Anda.");
  }
  if (res.status === 401 && token) {
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
  }
  if (!res.ok) {
    let msg = `Gagal mengunduh berkas (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.message) msg = body.message;
    } catch {
      // respons bukan JSON
    }
    throw new Error(msg);
  }
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match ? match[1] : fallbackName;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
