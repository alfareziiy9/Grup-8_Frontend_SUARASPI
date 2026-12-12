import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authService } from "../services/authService";
import { notificationService } from "../services/notificationService";
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken
} from "../services/apiClient";
import { swrCache } from "../utils/swrCache";

const AuthContext = createContext(null);
const MANAGER_ROLES = ["admin", "ketua_rt", "sekretaris_rt", "kepala_desa"];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const logout = useCallback(() => {
    clearStoredToken();
    swrCache.invalidateByPrefix("reports:");
    setUser(null);
    setUnreadNotifications(0);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await notificationService.getAll();
      setUnreadNotifications(res.unreadCount || 0);
    } catch {
      // Ignore silent notification polling errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) return null;
    try {
      const res = await authService.getProfile();
      setUser(res.data);
      return res.data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logout]);

  useEffect(() => {
    const verifySession = async () => {
      const token = getStoredToken();
      if (!token) {
        setLoadingAuth(false);
        return;
      }
      try {
        const res = await authService.getProfile();
        setUser(res.data);
        refreshNotifications();
      } catch (err) {
        if ([401, 403, 404].includes(err?.status)) {
          clearStoredToken();
          setUser(null);
        }
      } finally {
        setLoadingAuth(false);
      }
    };
    verifySession();
  }, [refreshNotifications]);

  const loginWarga = async ({ phone, password }) => {
    const res = await authService.loginWarga({ phone, password });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    refreshNotifications();
    return res.data.user;
  };

  const registerWarga = async ({ name, phone, password }) => {
    const res = await authService.registerWarga({ name, phone, password });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    refreshNotifications();
    return res.data.user;
  };

  const loginAdminStep1 = async ({ email, password }) => {
    const res = await authService.loginAdminStep1({ email, password });
    return res.data; // { requiresPin: true, pinToken, admin }
  };

  const verifyAdminPin = async ({ pin_token, pin }) => {
    const res = await authService.verifyAdminPin({ pin_token, pin });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    refreshNotifications();
    return res.data.user;
  };

  const isAdmin = MANAGER_ROLES.includes(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isAuthenticated: Boolean(user),
        loadingAuth,
        unreadNotifications,
        refreshNotifications,
        refreshUser,
        loginWarga,
        registerWarga,
        loginAdminStep1,
        verifyAdminPin,
        login: loginWarga,
        register: registerWarga,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return context;
};
