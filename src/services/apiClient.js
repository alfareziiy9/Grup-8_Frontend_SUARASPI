export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const TOKEN_STORAGE_KEY = "suaraspi_token";
const LEGACY_TOKEN_KEY = "portal_desa_token";

export const getStoredToken = () => {
  const current = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (current) return current;
  const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacy) {
    localStorage.setItem(TOKEN_STORAGE_KEY, legacy);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    return legacy;
  }
  return null;
};
export const setStoredToken = (token) => {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
};
export const clearStoredToken = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const request = async (endpoint, options = {}) => {
  const {
    method = "GET",
    body,
    headers = {},
    retries = method === "GET" ? 2 : 0,
    timeoutMs = 10000
  } = options;

  const url = `${API_BASE_URL}${endpoint}`;
  const token = getStoredToken();
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders = {
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers
  };

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: finalHeaders,
        body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await response.json()
        : { message: await response.text() };

      if (
        response.status === 401 &&
        token &&
        !options.skipAuthRedirect &&
        !endpoint.startsWith("/auth/login") &&
        !endpoint.startsWith("/auth/admin/")
      ) {
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      }

      if (!response.ok) {
        const shouldRetry = method === "GET" && [502, 503, 504].includes(response.status) && attempt < retries;
        if (shouldRetry) {
          await sleep(300 * Math.pow(2, attempt));
          continue;
        }
        const err = new Error(payload.message || `Permintaan gagal (${response.status})`);
        err.status = response.status;
        throw err;
      }

      return payload;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error.name === "AbortError"
        ? new Error("Koneksi ke server melebihi batas waktu (timeout).")
        : error;

      const isNetworkErr = error.name === "TypeError" || error.name === "AbortError";
      if (method === "GET" && isNetworkErr && attempt < retries) {
        await sleep(300 * Math.pow(2, attempt));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
};

export const apiClient = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PUT", body }),
  patch: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PATCH", body }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: "DELETE" })
};
