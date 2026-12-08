import { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  TrendingUp,
  Users,
  X
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { PageLoader } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { reportService } from "../../services/reportService";
import { categoryService } from "../../services/categoryService";
import { familyService } from "../../services/familyService";
import { formatKelurahanShort, formatRelativeTime, ROLE_LABELS, STATUS_CONFIG } from "../../utils/formatters";
import { AgendaCalendar } from "../../components/ui/AgendaCalendar";
import { CountUp, Reveal, Stagger, StaggerItem } from "../../components/ui/Motion";
import { AdminReportsTab } from "./AdminReportsTab";
import { AdminFamiliesTab } from "./AdminFamiliesTab";
import { AdminActivitiesTab } from "./AdminActivitiesTab";
import { AdminCategoriesTab } from "./AdminCategoriesTab";
import { AdminSettingsTab } from "./AdminSettingsTab";

const EASE = [0.22, 1, 0.36, 1];
const SPRING = { type: "spring", stiffness: 420, damping: 36 };

// sparkline dekoratif (bukan data nyata, hanya motif visual halus)
function Sparkline({ shape = "a", stroke = "#0e7d66" }) {
  const paths = {
    a: "M0 22 L14 16 L28 19 L42 9 L56 12 L70 4",
    b: "M0 10 L14 14 L28 8 L42 16 L56 11 L70 18",
    c: "M0 6 L14 10 L28 7 L42 4 L56 9 L70 3",
    d: "M0 16 L14 12 L28 18 L42 10 L56 14 L70 7"
  };
  return (
    <svg viewBox="0 0 70 26" className="w-16 h-6 overflow-visible" fill="none" aria-hidden>
      <path d={paths[shape]} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  );
}

function StatCard({ label, value, sub, dotClass, big, spark, trend }) {
  return (
    <StaggerItem className={big ? "sm:col-span-2 lg:col-span-1" : ""}>
      <div className="lift-on-hover motion-ease h-full bg-white border border-[#ece7dd] rounded-2xl p-5 shadow-soft hover:shadow-soft-md">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold text-[#5b6a62]">{label}</span>
          <span className={`w-2 h-2 rounded-full mt-1 ${dotClass}`} />
        </div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div className={`text-3xl font-extrabold tracking-tight ${big ? "text-brand-600" : "text-[#17211c]"}`}>
            <CountUp value={value} />
          </div>
          <Sparkline shape={spark} stroke={big ? "#0e7d66" : "#9bb3a8"} />
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-xs text-[#78867d]">
          {trend && (
            <span className="inline-flex items-center gap-0.5 font-bold text-brand-600">
              <TrendingUp className="w-3.5 h-3.5" />
              {trend}
            </span>
          )}
          <span>{sub}</span>
        </div>
      </div>
    </StaggerItem>
  );
}

export function AdminDashboardPage({ navigate }) {
  const { isAdmin, user, loadingAuth, logout } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [selectedDetailReport, setSelectedDetailReport] = useState(null);

  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [familyStats, setFamilyStats] = useState({ total_families: 0, pending_requests: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("Semua");
  const [channelFilter, setChannelFilter] = useState("Semua");
  const reportRequestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, categoryFilter, visibilityFilter, channelFilter]);

  const loadMeta = useCallback(async () => {
    try {
      const [statsRes, catsRes, famRes] = await Promise.all([
        reportService.getStats({ scope: "all" }),
        categoryService.getAll(),
        familyService.getAll()
      ]);
      setStats(statsRes.data);
      setCategories(catsRes.data || []);
      if (famRes.stats) {
        setFamilyStats(famRes.stats);
      }
    } catch (err) {
      showToast(err.message || "Gagal memuat statistik dashboard RT.", "error");
    }
  }, [showToast]);

  const loadReports = useCallback(async () => {
    const reqId = ++reportRequestIdRef.current;
    setLoading(true);
    try {
      const reportsRes = await reportService.getAll({
        scope: "all",
        page,
        limit: 15,
        sort: "newest",
        status: statusFilter,
        category_id: categoryFilter,
        visibility: visibilityFilter,
        source_channel: channelFilter,
        search: debouncedSearch
      });
      if (reqId !== reportRequestIdRef.current) return;
      setReports(reportsRes.data || []);
      if (reportsRes.pagination) {
        setPagination(reportsRes.pagination);
      }
    } catch (err) {
      if (reqId !== reportRequestIdRef.current) return;
      showToast(err.message || "Gagal memuat data laporan RT.", "error");
    } finally {
      if (reqId === reportRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [page, statusFilter, categoryFilter, visibilityFilter, channelFilter, debouncedSearch, showToast]);

  const loadDashboardData = useCallback(async () => {
    await Promise.all([loadReports(), loadMeta()]);
  }, [loadReports, loadMeta]);

  useEffect(() => {
    if (isAdmin) {
      loadMeta();
    }
  }, [isAdmin, loadMeta]);

  useEffect(() => {
    if (isAdmin) {
      loadReports();
    }
  }, [isAdmin, loadReports]);

  if (loadingAuth) {
    return <PageLoader />;
  }

  if (!isAdmin) {
    return (
      <div className="app-container py-12 flex justify-center">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-[#17211c]">Akses Khusus Pengurus RT</h1>
          <p className="text-base text-[#5b6a62] leading-relaxed">
            Halaman ini hanya dapat diakses oleh Ketua RT atau Pengurus RT yang telah login.
          </p>
          <Button size="lg" onClick={() => navigate("login", { mode: "pengurus" })} className="w-full">
            Masuk sebagai Pengurus RT
          </Button>
        </Card>
      </div>
    );
  }

  const summary = stats?.summary || {
    total: 0,
    menunggu: 0,
    dalam_proses: 0,
    selesai: 0,
    privat: 0
  };

  const kelShort = formatKelurahanShort(profile.kelurahan);
  const portalName = (profile.portal_name || "SUARASPI").trim();
  const initials = (user?.name || "RT")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  // menu dikelompokkan (grouped sidebar)
  const navGroups = [
    {
      label: "Ringkasan",
      items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }]
    },
    {
      label: "Operasional",
      items: [
        { id: "reports", label: "Laporan", icon: FileText },
        {
          id: "families",
          label: "Data Warga",
          icon: Users,
          badge: familyStats.pending_requests > 0 ? familyStats.pending_requests : null
        },
        { id: "activities", label: "Pengumuman", icon: Megaphone }
      ]
    },
    {
      label: "Konfigurasi",
      items: [
        { id: "categories", label: "Kategori", icon: Layers },
        { id: "settings", label: "Pengaturan", icon: Settings }
      ]
    }
  ];

  const tabTitles = {
    dashboard: "Dashboard Ringkasan",
    reports: "Daftar Laporan Warga",
    families: "Data Kartu Keluarga & Warga",
    activities: "Pengumuman & Agenda Rapat RT",
    categories: "Manajemen Kategori",
    settings: "Pengaturan Profil & Keamanan RT"
  };

  const selesaiPct = summary.total > 0 ? Math.round((summary.selesai / summary.total) * 100) : 0;
  const perluTindakan = summary.perlu_tindakan ?? summary.menunggu ?? 0;
  const maxCat = Math.max(1, ...(stats?.byCategory || []).map((c) => c.count || 0));

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedDetailReport(null);
    setMobileMenuOpen(false);
  };

  const submitTopSearch = (e) => {
    e.preventDefault();
    if (activeTab !== "reports") switchTab("reports");
  };

  // render daftar menu (dipakai desktop & mobile)
  const renderNav = (showLabels, idSuffix) =>
    navGroups.map((group) => (
      <div key={group.label} className="space-y-1">
        {showLabels && (
          <div className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
            {group.label}
          </div>
        )}
        {group.items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={!showLabels ? item.label : undefined}
              onClick={() => switchTab(item.id)}
              className={`relative w-full flex items-center ${showLabels ? "justify-between" : "justify-center"} px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer active:scale-[0.99] ${
                active ? "text-white" : "text-emerald-100/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`admin-active-${idSuffix}`}
                  className="absolute inset-0 rounded-xl bg-white/20 ring-1 ring-white/10"
                  transition={SPRING}
                />
              )}
              <span className={`relative z-10 inline-flex items-center ${showLabels ? "gap-3" : ""}`}>
                <Icon className="w-4 h-4 shrink-0" />
                {showLabels && <span>{item.label}</span>}
              </span>
              {showLabels && item.badge && (
                <span className="relative z-10 min-w-5 h-5 px-1.5 rounded-full bg-[#e59f24] text-[#1b241f] text-xs font-extrabold inline-flex items-center justify-center">
                  {item.badge}
                </span>
              )}
              {!showLabels && item.badge && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#e59f24]" />
              )}
            </button>
          );
        })}
      </div>
    ));

  return (
    <div className="min-h-screen bg-[#f3f8f5] flex">
      {/* ===== Sidebar Desktop (grouped + collapsible) ===== */}
      <aside
        className={`${collapsed ? "w-[76px]" : "w-64"} bg-[#0c5340] text-white hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen transition-[width] duration-300 motion-ease`}
      >
        <div className={`${collapsed ? "px-3" : "px-4"} pt-5 space-y-5 overflow-hidden`}>
          {/* Brand + collapse toggle */}
          <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} gap-2`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                <img src="/images/logo-suaraspi.png" alt={portalName} className="w-full h-full object-contain brightness-0 invert" />
              </div>
              {!collapsed && (
                <div className="leading-tight min-w-0">
                  <div className="text-base font-extrabold tracking-tight truncate">{portalName}</div>
                  <div className="text-[11px] text-emerald-100/70 truncate">{profile.rt_label} {kelShort}</div>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 inline-flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Ciutkan sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="w-full h-8 rounded-lg hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
              aria-label="Lebarkan sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          <nav className="space-y-0.5" aria-label="Menu Dashboard RT">
            {renderNav(!collapsed, "desk")}
          </nav>
        </div>

        {/* Profile + actions bawah */}
        <div className={`${collapsed ? "px-3" : "px-4"} pb-5 pt-4 border-t border-white/10 space-y-1`}>
          {!collapsed && (
            <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
              <div className="w-9 h-9 rounded-full bg-[#e59f24] text-[#1b241f] text-xs font-extrabold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="leading-tight min-w-0">
                <div className="text-xs font-bold text-white truncate">{user?.name}</div>
                <div className="text-[11px] text-emerald-100/70 truncate">{ROLE_LABELS[user?.role] || user?.role}</div>
              </div>
            </div>
          )}
          <button
            type="button"
            title={collapsed ? "Portal Warga" : undefined}
            onClick={() => navigate("home", { view: "public" })}
            className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-xl text-sm font-medium text-emerald-100/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Portal Warga</span>}
          </button>
          <button
            type="button"
            title={collapsed ? "Keluar" : undefined}
            onClick={() => {
              logout();
              navigate("home");
            }}
            className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-xl text-sm font-medium text-emerald-100/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Keluar Sistem</span>}
          </button>
        </div>
      </aside>

      {/* ===== Main Column ===== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar: title + search + notif + avatar */}
        <header className="h-16 bg-white/90 backdrop-blur-xl border-b border-[#e6e0d4] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl border border-[#e6e0d4] text-[#17211c] hover:bg-[#eef8f4] inline-flex items-center justify-center cursor-pointer"
              aria-label="Buka menu sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeTab === "reports" && selectedDetailReport ? (
              <button
                type="button"
                onClick={() => setSelectedDetailReport(null)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar
              </button>
            ) : (
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-[#17211c] truncate leading-tight">
                  {tabTitles[activeTab] || "Dashboard"}
                </h2>
                <p className="text-[11px] text-[#78867d] truncate hidden sm:block">
                  {profile.rt_label} {kelShort}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <form onSubmit={submitTopSearch} className="hidden md:block relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9aa79e]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari laporan…"
                className="w-48 lg:w-60 h-10 pl-9 pr-3 rounded-xl bg-[#f3f0e9] border border-transparent focus:bg-white focus:border-brand-400 focus:ring-4 focus:ring-brand-100 outline-none text-sm text-[#17211c] transition-colors"
              />
            </form>

            <button
              type="button"
              onClick={() => {
                setStatusFilter("Perlu Tindakan");
                switchTab("reports");
              }}
              className="relative w-10 h-10 rounded-xl border border-[#e6e0d4] text-[#5b6a62] hover:bg-[#eef8f4] inline-flex items-center justify-center cursor-pointer"
              aria-label="Laporan perlu tindakan"
            >
              <Bell className="w-5 h-5" />
              {perluTindakan > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#e5484d] text-white text-[10px] font-bold inline-flex items-center justify-center">
                  {perluTindakan > 9 ? "9+" : perluTindakan}
                </span>
              )}
            </button>

            <div className="w-9 h-9 rounded-full bg-brand-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              {initials}
            </div>
          </div>
        </header>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-[#0b241c]/50 backdrop-blur-sm"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="relative w-64 bg-[#0c5340] text-white flex flex-col justify-between py-5 z-10"
              >
                <div className="px-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base">{portalName}</span>
                    <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer" aria-label="Tutup menu">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <nav className="space-y-0.5">{renderNav(true, "mob")}</nav>
                </div>
                <div className="px-4 border-t border-white/10 pt-4 space-y-1">
                  <button type="button" onClick={() => navigate("home", { view: "public" })} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-emerald-100/80 hover:bg-white/10 cursor-pointer">
                    <Globe className="w-4 h-4" /> Portal Warga
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate("home");
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-emerald-100/80 hover:bg-white/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Keluar Sistem
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Content */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          {activeTab === "dashboard" && (
            <div className="space-y-6 max-w-6xl">
              {/* Greeting ringkas */}
              <Reveal>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-extrabold text-[#17211c] tracking-tight">
                      Selamat datang, {(user?.name || "Pengurus").split(" ")[0]} 👋
                    </h1>
                    <p className="text-sm text-[#5b6a62] mt-1">Ringkasan aktivitas warga {profile.rt_label} {kelShort} hari ini.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => switchTab("reports")}>
                    Kelola Laporan <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </Reveal>

              {/* Bento stat cards (sparkline + trend) */}
              <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Laporan Masuk" value={summary.total} sub="Aspirasi & aduan warga" dotClass="bg-brand-600" spark="d" />
                <StatCard label="Sedang Diproses" value={summary.dalam_proses ?? summary.diproses ?? 0} sub="Penanganan berjalan" dotClass="bg-[#3a8f79]" spark="b" />
                <StatCard label="Selesai Ditangani" value={summary.selesai} sub="tuntas" dotClass="bg-brand-600" spark="c" big trend={`${selesaiPct}%`} />
                <StatCard label="Menunggu Verifikasi" value={summary.menunggu || 0} sub={`${summary.privat || 0} surat privat`} dotClass="bg-[#e59f24]" spark="a" />
              </Stagger>

              {/* Big chart + Perlu Tindakan */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <Reveal className="lg:col-span-8">
                  <Card className="p-6 space-y-5">
                    <div className="flex items-center justify-between gap-4 border-b border-[#ece7dd] pb-4">
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-[#17211c]">Sebaran Laporan per Kategori</h3>
                        <p className="text-xs text-[#5b6a62] mt-0.5">Rekap kategori aktif &amp; selesai di {profile.rt_label}</p>
                      </div>
                      <Button size="sm" variant="ghost" className="shrink-0" onClick={() => switchTab("reports")}>
                        Semua <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                    {(stats?.byCategory || []).length === 0 ? (
                      <div className="py-8 text-center text-sm text-[#78867d]">Belum ada data kategori.</div>
                    ) : (
                      <div className="flex items-end gap-3 sm:gap-4 h-52 pt-2">
                        {(stats?.byCategory || []).slice(0, 7).map((cat, i) => {
                          const h = Math.max(6, Math.round(((cat.count || 0) / maxCat) * 100));
                          return (
                            <div key={cat.id} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-2">
                              <span className="text-xs font-bold text-[#0e7d66]">{cat.count || 0}</span>
                              <motion.div
                                initial={{ height: 0 }}
                                whileInView={{ height: `${h}%` }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.7, ease: EASE, delay: i * 0.06 }}
                                className="w-full rounded-t-lg bg-gradient-to-t from-brand-600 to-brand-400 min-h-1.5"
                              />
                              <span className="text-[10px] text-[#78867d] text-center leading-tight line-clamp-2 w-full">{cat.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                </Reveal>

                <Reveal delay={0.1} className="lg:col-span-4">
                  <Card className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#ece7dd] pb-4">
                      <h3 className="text-base font-extrabold text-[#17211c]">Perlu Tindakan</h3>
                      <Badge variant="warning"><Clock className="w-3.5 h-3.5" />{perluTindakan}</Badge>
                    </div>
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("Perlu Tindakan");
                          switchTab("reports");
                        }}
                        className="group w-full p-3.5 rounded-xl bg-[#eef8f4] hover:bg-brand-100 border border-[#e6e0d4] text-left flex items-center justify-between gap-2 cursor-pointer motion-ease"
                      >
                        <span className="text-sm font-bold text-[#17211c]">Tindak lanjuti laporan</span>
                        <Badge variant="warning">{perluTindakan}</Badge>
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab("families")}
                        className="group w-full p-3.5 rounded-xl bg-[#eef8f4] hover:bg-brand-100 border border-[#e6e0d4] text-left flex items-center justify-between gap-2 cursor-pointer motion-ease"
                      >
                        <span className="text-sm font-bold text-[#17211c]">Verifikasi data KK</span>
                        <Badge variant="neutral">{familyStats.pending_requests || 0}</Badge>
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab("activities")}
                        className="group w-full p-3.5 rounded-xl bg-[#eef8f4] hover:bg-brand-100 border border-[#e6e0d4] text-left flex items-center justify-between gap-2 cursor-pointer motion-ease"
                      >
                        <span className="text-sm font-bold text-[#17211c]">Kelola pengumuman RT</span>
                        <ArrowRight className="w-4 h-4 text-brand-600 transition-transform group-hover:translate-x-1" />
                      </button>
                    </div>
                  </Card>
                </Reveal>
              </div>

              {/* Aktivitas terbaru + Agenda */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <Reveal className="lg:col-span-7">
                  <Card className="p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#ece7dd] pb-4">
                      <h3 className="text-base font-extrabold text-[#17211c]">Aktivitas Terbaru</h3>
                      <Button size="sm" variant="ghost" onClick={() => switchTab("reports")}>
                        Semua <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                    {reports.length === 0 ? (
                      <div className="py-8 text-center text-sm text-[#78867d]">Belum ada laporan terbaru.</div>
                    ) : (
                      <ul className="divide-y divide-[#f1ece2]">
                        {reports.slice(0, 5).map((r) => {
                          const meta = STATUS_CONFIG[r.status] || STATUS_CONFIG.Menunggu;
                          const rInit = (r.reporter_name || "A").trim()[0]?.toUpperCase() || "A";
                          return (
                            <li key={r.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  switchTab("reports");
                                  setSelectedDetailReport(r);
                                }}
                                className="group w-full py-3 flex items-center gap-3 text-left cursor-pointer"
                              >
                                <span className="w-9 h-9 rounded-full bg-brand-50 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0">
                                  {rInit}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-bold text-[#17211c] truncate group-hover:text-brand-700">{r.title}</div>
                                  <div className="text-[11px] text-[#78867d] truncate">
                                    <span className="font-mono">{r.tracking_code}</span> • {formatRelativeTime(r.created_at)}
                                  </div>
                                </div>
                                <Badge variant={meta.variant} className="shrink-0">{r.status}</Badge>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Card>
                </Reveal>

                <Reveal delay={0.1} className="lg:col-span-5">
                  <AgendaCalendar onOpenAgenda={() => switchTab("activities")} />
                </Reveal>
              </div>
            </div>
          )}

          {activeTab === "reports" && (
            <AdminReportsTab
              reports={reports}
              pagination={pagination}
              page={page}
              setPage={setPage}
              categories={categories}
              stats={stats}
              loading={loading}
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              visibilityFilter={visibilityFilter}
              setVisibilityFilter={setVisibilityFilter}
              channelFilter={channelFilter}
              setChannelFilter={setChannelFilter}
              selectedDetailReport={selectedDetailReport}
              setSelectedDetailReport={setSelectedDetailReport}
              onRefresh={loadDashboardData}
            />
          )}

          {activeTab === "families" && <AdminFamiliesTab onStatsUpdate={setFamilyStats} />}

          {activeTab === "activities" && <AdminActivitiesTab reports={reports} />}

          {activeTab === "categories" && (
            <AdminCategoriesTab categories={categories} onRefresh={loadDashboardData} />
          )}

          {activeTab === "settings" && <AdminSettingsTab />}
        </div>
      </div>
    </div>
  );
}
