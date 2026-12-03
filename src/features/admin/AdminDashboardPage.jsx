import { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Check,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Users,
  X
} from "lucide-react";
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
import { formatKelurahanShort, ROLE_LABELS } from "../../utils/formatters";
import { AdminReportsTab } from "./AdminReportsTab";
import { AdminFamiliesTab } from "./AdminFamiliesTab";
import { AdminActivitiesTab } from "./AdminActivitiesTab";
import { AdminCategoriesTab } from "./AdminCategoriesTab";
import { AdminSettingsTab } from "./AdminSettingsTab";

export function AdminDashboardPage({ navigate }) {
  const { isAdmin, user, loadingAuth, logout } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
          <h1 className="text-2xl font-extrabold text-[#0f261f]">Akses Khusus Pengurus RT</h1>
          <p className="text-base text-[#526a61] leading-relaxed">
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

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "reports", label: "Laporan", icon: FileText },
    {
      id: "families",
      label: "Data Warga",
      icon: Users,
      badge: familyStats.pending_requests > 0 ? familyStats.pending_requests : null
    },
    { id: "activities", label: "Pengumuman", icon: Megaphone },
    { id: "categories", label: "Kategori", icon: Layers },
    { id: "settings", label: "Pengaturan", icon: Settings }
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

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedDetailReport(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f4fbf7] flex">
      {/* Sidebar Desktop */}
      <aside className="w-64 bg-[#115a41] text-white hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="p-5 space-y-6">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/15 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/images/logo-suaraspi.png"
                  alt={portalName}
                  className="w-full h-full object-contain brightness-0 invert"
                />
              </div>
              <div className="leading-tight min-w-0">
                <div className="text-base font-extrabold tracking-tight truncate">
                  {portalName}
                </div>
                <div className="text-[11px] text-emerald-100/80">Suara Warga &amp; Pelayanan</div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold text-emerald-50">
              <span className="w-2 h-2 rounded-full bg-[#e59f24]" />
              <span className="truncate">
                {profile.rt_label} {kelShort}
              </span>
            </div>
          </div>

          {/* Menu Sidebar */}
          <nav className="space-y-1" aria-label="Menu Dashboard RT">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-white/20 text-white"
                      : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#e59f24] text-[#142a21] text-xs font-extrabold inline-flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Actions */}
        <div className="p-5 border-t border-white/15 space-y-1">
          <button
            type="button"
            onClick={() => navigate("home", { view: "public" })}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-100/85 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>Portal Warga</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("home");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-100/85 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Keluar Sistem</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Bar */}
        <header className="h-16 bg-white border-b border-[#dceae2] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#dceae2] text-[#0f261f] hover:bg-[#f4faf7] cursor-pointer"
              aria-label="Buka menu sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activeTab === "reports" && selectedDetailReport ? (
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedDetailReport(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b4d36] hover:underline cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Daftar Laporan
                </button>
                <span className="text-[#cde0d5] hidden sm:inline">|</span>
                <span className="text-sm font-medium text-[#526a61] truncate hidden sm:inline">
                  Detail Laporan Warga - #{selectedDetailReport.tracking_code}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-[#0f261f] truncate">
                  {tabTitles[activeTab] || "Dashboard"}
                </h2>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-[#e7f4ed] text-[#0b4d36] text-xs font-bold shrink-0">
                  {profile.rt_label}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#0b4d36] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold text-[#0f261f]">{user?.name}</div>
                <div className="text-[11px] text-[#526a61]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("home");
              }}
              className="hidden sm:inline-flex items-center gap-1.5 pl-3 ml-1 border-l border-[#dceae2] text-xs font-semibold text-[#526a61] hover:text-[#0b4d36] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-64 bg-[#115a41] text-white flex flex-col justify-between p-5 z-10">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-base">{portalName}</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                    aria-label="Tutup menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => switchTab(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                          active ? "bg-white/20 text-white" : "text-emerald-100/85 hover:bg-white/10"
                        }`}
                      >
                        <span className="inline-flex items-center gap-3">
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#e59f24] text-[#142a21] text-xs font-bold">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-white/15 pt-4 space-y-1">
                <button
                  type="button"
                  onClick={() => navigate("home", { view: "public" })}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-emerald-100 cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  Portal Warga
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("home");
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-emerald-100 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar Sistem
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-4 sm:p-8 flex-1">
          {activeTab === "dashboard" && (
            <div className="space-y-6 max-w-6xl">
              {/* 4 KPI Cards (Dashboard.png) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#526a61]">
                    <span>Total Laporan Masuk</span>
                    <span className="w-2 h-2 rounded-full bg-[#0b4d36]" />
                  </div>
                  <div className="text-3xl font-extrabold text-[#0f261f]">{summary.total}</div>
                  <div className="text-xs text-[#6b857a]">Aspirasi &amp; aduan warga</div>
                </Card>

                <Card className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#526a61]">
                    <span>Sedang Diproses</span>
                    <span className="w-2 h-2 rounded-full bg-[#3b6e5c]" />
                  </div>
                  <div className="text-3xl font-extrabold text-[#0f261f]">
                    {summary.dalam_proses ?? summary.diproses ?? 0}
                  </div>
                  <div className="text-xs text-[#6b857a]">Tindakan penanganan warga</div>
                </Card>

                <Card className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#526a61]">
                    <span>Selesai Ditangani</span>
                    <span className="w-2 h-2 rounded-full bg-[#0b4d36]" />
                  </div>
                  <div className="text-3xl font-extrabold text-[#0b4d36]">{summary.selesai}</div>
                  <div className="text-xs text-[#6b857a]">
                    Terselesaikan tuntas ({selesaiPct}%)
                  </div>
                </Card>

                <Card className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#526a61]">
                    <span>Menunggu Verifikasi</span>
                    <span className="w-2 h-2 rounded-full bg-[#e59f24]" />
                  </div>
                  <div className="text-3xl font-extrabold text-[#0f261f]">
                    {summary.menunggu || 0}
                  </div>
                  <div className="text-xs text-[#6b857a]">
                    {summary.privat || 0} pengajuan surat privat
                  </div>
                </Card>
              </div>

              {/* Ringkasan Penanganan & Sebaran Kategori */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <Card className="lg:col-span-7 p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4 border-b border-[#ebf3ee] pb-4">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#0f261f]">
                        Sebaran Laporan per Kategori
                      </h3>
                      <p className="text-xs text-[#526a61] mt-0.5">
                        Rekap kategori laporan aktif &amp; selesai di{" "}
                        <span className="whitespace-nowrap">{profile.rt_label}</span>
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 whitespace-nowrap"
                      onClick={() => switchTab("reports")}
                    >
                      Lihat Semua
                    </Button>
                  </div>

                  <div className="space-y-3.5">
                    {(stats?.byCategory || []).map((cat) => {
                      const widthPct =
                        cat.count > 0
                          ? Math.max(6, Math.round(((cat.count || 0) / Math.max(1, summary.total)) * 100))
                          : 0;
                      return (
                        <div key={cat.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold">
                            <span className="text-[#0f261f]">{cat.name}</span>
                            <span className="text-[#0b4d36]">{cat.count || 0} Laporan</span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#edf5f0] overflow-hidden">
                            <div
                              style={{ width: `${widthPct}%` }}
                              className="h-full rounded-full bg-[#0b4d36]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="lg:col-span-5 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#ebf3ee] pb-4">
                    <h3 className="text-base font-extrabold text-[#0f261f]">Aksi Cepat Pengurus</h3>
                    <Badge variant="success">
                      <Check className="w-3.5 h-3.5" />
                      Aktif
                    </Badge>
                  </div>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter("Perlu Tindakan");
                        switchTab("reports");
                      }}
                      className="w-full p-3.5 rounded-xl bg-[#f4faf7] hover:bg-[#e7f4ed] border border-[#dceae2] text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#0f261f]">
                        Tindak Lanjuti Laporan Masuk
                      </span>
                      <Badge variant="warning">{summary.perlu_tindakan ?? summary.menunggu}</Badge>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab("families")}
                      className="w-full p-3.5 rounded-xl bg-[#f4faf7] hover:bg-[#e7f4ed] border border-[#dceae2] text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#0f261f]">
                        Verifikasi Pengajuan Data KK
                      </span>
                      <Badge variant="neutral">{familyStats.pending_requests || 0}</Badge>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab("activities")}
                      className="w-full p-3.5 rounded-xl bg-[#f4faf7] hover:bg-[#e7f4ed] border border-[#dceae2] text-left flex items-center justify-between cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#0f261f]">
                        Kelola Pengumuman &amp; Rapat RT
                      </span>
                      <span className="text-xs font-bold text-[#0b4d36]">Buka →</span>
                    </button>
                  </div>
                </Card>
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
