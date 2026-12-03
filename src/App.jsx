import { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RtProfileProvider } from "./context/RtProfileContext";
import { ToastProvider } from "./context/ToastContext";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { PageLoader } from "./components/ui/Skeleton";
import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";

// Code Splitting & Lazy Loading untuk Fast Page Rendering
const HomePage = lazy(() =>
  import("./features/home/HomePage").then((m) => ({ default: m.HomePage }))
);
const ReportsPage = lazy(() =>
  import("./features/reports/ReportsPage").then((m) => ({ default: m.ReportsPage }))
);
const SubmitReportPage = lazy(() =>
  import("./features/reports/SubmitReportPage").then((m) => ({ default: m.SubmitReportPage }))
);
const TrackReportPage = lazy(() =>
  import("./features/reports/TrackReportPage").then((m) => ({ default: m.TrackReportPage }))
);
const ActivitiesPage = lazy(() =>
  import("./features/activities/ActivitiesPage").then((m) => ({ default: m.ActivitiesPage }))
);
const CitizenPortalPage = lazy(() =>
  import("./features/citizen/CitizenPortalPage").then((m) => ({ default: m.CitizenPortalPage }))
);
const LoginPage = lazy(() =>
  import("./features/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import("./features/admin/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);
const TransparencyPage = lazy(() =>
  import("./features/transparency/TransparencyPage").then((m) => ({ default: m.TransparencyPage }))
);

const PATH_TO_PAGE = {
  "/": "home",
  "/beranda": "home",
  "/laporan": "reports",
  "/kirim": "submit",
  "/lacak": "track",
  "/kegiatan": "activities",
  "/transparansi": "transparency",
  "/warga": "portal",
  "/login": "login",
  "/admin": "admin"
};

const PAGE_TO_PATH = {
  home: "/",
  reports: "/laporan",
  submit: "/kirim",
  track: "/lacak",
  activities: "/kegiatan",
  transparency: "/transparansi",
  portal: "/warga",
  login: "/login",
  admin: "/admin"
};

const resolveRouteFromLocation = () => {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const page = PATH_TO_PAGE[path] || "home";
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code") || "";
  const tab = params.get("tab") || "";
  const redirect = params.get("redirect") || "";
  const mode = params.get("mode") || "";
  const view = params.get("view") || (path === "/beranda" ? "public" : "");
  return { page, code, tab, redirect, mode, view };
};

function AppShell() {
  const { isAuthenticated, isAdmin, loadingAuth } = useAuth();
  const initial = resolveRouteFromLocation();
  const [currentPage, setCurrentPage] = useState(initial.page);
  const [routeParams, setRouteParams] = useState({
    code: initial.code,
    tab: initial.tab,
    redirect: initial.redirect,
    mode: initial.mode,
    view: initial.view
  });

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRouteFromLocation();
      setCurrentPage(next.page);
      setRouteParams({
        code: next.code,
        tab: next.tab,
        redirect: next.redirect,
        mode: next.mode,
        view: next.view
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Saat sudah login, arahkan "/" dan "/login" ke halaman utama peran masing-masing
  // (kecuali akses eksplisit ke "/beranda" atau "/?view=public" untuk melihat statistik publik)
  useEffect(() => {
    if (loadingAuth || !isAuthenticated) return;
    const defaultPage = isAdmin ? "admin" : "portal";
    const hasValidRedirect =
      currentPage === "login" &&
      routeParams.redirect &&
      Object.hasOwn(PAGE_TO_PATH, routeParams.redirect) &&
      routeParams.redirect !== "login" &&
      (routeParams.redirect !== "admin" || isAdmin);
    const targetPage = hasValidRedirect ? routeParams.redirect : defaultPage;
    const isExplicitPublicHome = currentPage === "home" && routeParams.view === "public";
    if ((currentPage === "home" && !isExplicitPublicHome) || currentPage === "login") {
      const targetPath = PAGE_TO_PATH[targetPage] || "/warga";
      if (window.location.pathname + window.location.search !== targetPath) {
        window.history.replaceState({}, "", targetPath);
      }
      setCurrentPage(targetPage);
      setRouteParams({});
    }
  }, [loadingAuth, isAuthenticated, isAdmin, currentPage, routeParams.view, routeParams.redirect]);

  const navigate = useCallback((destination, params = {}) => {
    const safeDest = Object.hasOwn(PAGE_TO_PATH, destination) ? destination : "home";
    const basePath =
      safeDest === "home" && params.view === "public"
        ? "/beranda"
        : PAGE_TO_PATH[safeDest] || "/";
    const search = new URLSearchParams();
    if (params.code) search.set("code", params.code);
    if (params.tab) search.set("tab", params.tab);
    if (params.redirect) search.set("redirect", params.redirect);
    if (params.mode) search.set("mode", params.mode);
    const qs = search.toString();
    const targetUrl = `${basePath}${qs ? `?${qs}` : ""}`;

    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }

    setCurrentPage(safeDest);
    setRouteParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const showAdminShell = currentPage === "admin" && isAdmin && !loadingAuth;

  return (
    <div className="min-h-screen flex flex-col">
      {!showAdminShell && <Navbar currentPage={currentPage} navigate={navigate} />}

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          {currentPage === "home" && <HomePage navigate={navigate} />}
          {currentPage === "reports" && <ReportsPage navigate={navigate} />}
          {currentPage === "submit" && <SubmitReportPage navigate={navigate} />}
          {currentPage === "track" && (
            <TrackReportPage initialCode={routeParams.code || ""} navigate={navigate} />
          )}
          {currentPage === "activities" && <ActivitiesPage navigate={navigate} />}
          {currentPage === "transparency" && <TransparencyPage navigate={navigate} />}
          {currentPage === "portal" && (
            <CitizenPortalPage initialTab={routeParams.tab || "family"} navigate={navigate} />
          )}
          {currentPage === "login" && (
            <LoginPage
              navigate={navigate}
              redirectTo={routeParams.redirect || ""}
              initialMode={routeParams.mode || ""}
            />
          )}
          {currentPage === "admin" && <AdminDashboardPage navigate={navigate} />}
        </Suspense>
      </main>

      {!showAdminShell && <Footer navigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RtProfileProvider>
        <AuthProvider>
          <ToastProvider>
            <AppShell />
          </ToastProvider>
        </AuthProvider>
      </RtProfileProvider>
    </ErrorBoundary>
  );
}
