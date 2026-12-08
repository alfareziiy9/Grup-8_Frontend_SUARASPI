import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { getToken, clearToken } from "../services/apiClient.js";
import { getMe, isManager } from "../services/authService.js";

/**
 * Konteks sesi & role, terhubung ke backend SUARASPI.
 * - Token JWT disimpan di localStorage (suaraspi_token) via apiClient.
 * - Saat mount, bila ada token, profil dimuat via GET /api/auth/me.
 * - Role: 'publik' | 'warga' | 'ketua_rt' | 'sekretaris_rt' | 'admin' | 'kepala_desa'.
 *
 * Mode demo (VITE_DEMO_MODE != 'false'): memungkinkan menelusuri seluruh alur
 * tanpa backend. Login demo menyimpan sesi lokal tanpa token. Matikan di produksi.
 */
const AuthContext = createContext(null);
const DEMO_KEY = "suaraspi_demo_user";
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== "false";

function readDemo() {
  try {
    const raw = sessionStorage.getItem(DEMO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (getToken()) {
      try {
        const me = await getMe();
        setUser(me);
        return me;
      } catch {
        clearToken();
      }
    }
    // fallback: sesi demo lokal
    const demo = DEMO_MODE ? readDemo() : null;
    setUser(demo);
    setLoading(false);
    return demo;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refresh();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  const demoLogin = useCallback((role) => {
    const u = {
      id: role === "warga" ? "demo-warga" : "demo-ketua",
      name: role === "warga" ? "Warga Demo" : "Ketua RT Demo",
      role,
      demo: true,
    };
    try {
      sessionStorage.setItem(DEMO_KEY, JSON.stringify(u));
    } catch {
      /* abaikan */
    }
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    try {
      sessionStorage.removeItem(DEMO_KEY);
    } catch {
      /* abaikan */
    }
    setUser(null);
  }, []);

  const role = user ? user.role : "publik";

  const value = useMemo(
    () => ({
      user,
      role,
      loading,
      isAuthenticated: Boolean(user),
      isManager: isManager(role),
      demoMode: DEMO_MODE,
      setUser,
      demoLogin,
      refresh,
      logout,
    }),
    [user, role, loading, demoLogin, refresh, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}
