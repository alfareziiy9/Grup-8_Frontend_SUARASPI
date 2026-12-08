import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import StitchScreen from "./StitchScreen.jsx";
import SiteFooter from "./SiteFooter.jsx";
import NotFound from "./NotFound.jsx";
import { SCREENS, SCRIPTS } from "./screens.generated.js";
import { ROUTE_META } from "./links.generated.js";
import { useAuth } from "./AuthContext.jsx";
import { homeForRole } from "../services/authService.js";

// Layar otentikasi/umum yang tidak menampilkan footer & tidak boleh diakses saat sudah login.
const AUTH_SCREENS = new Set([
  "/masuk", "/daftar", "/daftar/berhasil", "/lupa-sandi", "/lupa-sandi/terkirim",
  "/masuk/ketua", "/masuk/ketua/pin", "/sesi-berakhir",
]);
const NO_FOOTER = new Set([...AUTH_SCREENS, "/warga/menu", "/admin/menu"]);

function Loader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-light-surface">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-light-outline-variant border-t-light-primary" />
    </div>
  );
}

/**
 * Gerbang akses sesuai batasan peran:
 *  - publik  : terbuka untuk umum. Jika sudah login, layar auth dialihkan ke beranda peran.
 *  - warga   : wajib login (warga maupun pengurus boleh).
 *  - admin   : khusus pengurus (Ketua RT). Warga dialihkan ke beranda warga.
 */
function PageShell({ meta }) {
  const { isAuthenticated, isManager, role, loading } = useAuth();

  useEffect(() => {
    document.title = `${meta.title} — SuaraSPI RT 14 / RW 13`;
  }, [meta.title]);

  if (loading) return <Loader />;

  if (meta.role === "publik") {
    if (isAuthenticated && AUTH_SCREENS.has(meta.path) && meta.path !== "/sesi-berakhir") {
      return <Navigate to={homeForRole(role)} replace />;
    }
  } else if (meta.role === "warga") {
    if (!isAuthenticated) return <Navigate to="/masuk" replace state={{ from: meta.path }} />;
  } else if (meta.role === "admin") {
    if (!isAuthenticated) return <Navigate to="/masuk/ketua" replace state={{ from: meta.path }} />;
    if (!isManager) return <Navigate to="/warga/beranda" replace />;
  }

  const showFooter = !NO_FOOTER.has(meta.path);
  return (
    <div className="flex min-h-screen flex-col">
      <StitchScreen
        key={meta.path}
        path={meta.path}
        role={meta.role}
        html={SCREENS[meta.path]}
        script={SCRIPTS[meta.path]}
      />
      {showFooter && <SiteFooter />}
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, [location]);

  // Penanganan global sesi berakhir (401) & akses ditolak (403) dari apiClient.
  useEffect(() => {
    const onExpired = () => navigate("/sesi-berakhir");
    const onDenied = () => navigate("/sesi-berakhir?code=403");
    window.addEventListener("spi:session-expired", onExpired);
    window.addEventListener("spi:access-denied", onDenied);
    return () => {
      window.removeEventListener("spi:session-expired", onExpired);
      window.removeEventListener("spi:access-denied", onDenied);
    };
  }, [navigate]);

  return (
    <Routes>
      {ROUTE_META.map((meta) => (
        <Route key={meta.path} path={meta.path} element={<PageShell meta={meta} />} />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
