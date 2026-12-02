import { useState, useEffect, useCallback } from "react";
import { Calendar, FileText, Layers, Settings, Users } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { reportService } from "../../services/reportService";
import { categoryService } from "../../services/categoryService";
import { familyService } from "../../services/familyService";
import { AdminReportsTab } from "./AdminReportsTab";
import { AdminFamiliesTab } from "./AdminFamiliesTab";
import { AdminActivitiesTab } from "./AdminActivitiesTab";
import { AdminCategoriesTab } from "./AdminCategoriesTab";
import { AdminSettingsTab } from "./AdminSettingsTab";

export function AdminDashboardPage({ navigate }) {
  const { isAdmin, user } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("reports");
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [familyStats, setFamilyStats] = useState({ total_families: 0, pending_requests: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Perlu Tindakan");
  const [visibilityFilter, setVisibilityFilter] = useState("Semua");
  const [channelFilter, setChannelFilter] = useState("Semua");

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsRes, statsRes, catsRes, famRes] = await Promise.all([
        reportService.getAll({
          scope: "all",
          limit: 50,
          sort: "newest",
          status: statusFilter,
          visibility: visibilityFilter,
          source_channel: channelFilter,
          search
        }),
        reportService.getStats({ scope: "all" }),
        categoryService.getAll(),
        familyService.getAll()
      ]);
      setReports(reportsRes.data || []);
      setStats(statsRes.data);
      setCategories(catsRes.data || []);
      if (famRes.stats) {
        setFamilyStats(famRes.stats);
      }
    } catch (err) {
      showToast(err.message || "Gagal memuat data dashboard RT.", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, visibilityFilter, channelFilter, search, showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadDashboardData();
    }
  }, [isAdmin, loadDashboardData]);

  if (!isAdmin) {
    return (
      <div className="app-container py-12 flex justify-center">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900">Akses Khusus Pengurus RT</h1>
          <p className="text-base text-slate-600 leading-relaxed">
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

  const tabs = [
    { id: "reports", label: `Laporan (${summary.total})`, icon: FileText },
    {
      id: "families",
      label: "Data KK",
      icon: Users,
      badge: familyStats.pending_requests > 0 ? familyStats.pending_requests : null
    },
    { id: "activities", label: "Rapat & Kegiatan", icon: Calendar },
    { id: "categories", label: "Kategori", icon: Layers },
    { id: "settings", label: "Profil RT", icon: Settings }
  ];

  return (
    <div className="app-container py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Dashboard Pengelolaan {profile.rt_label}
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Masuk sebagai <strong className="text-slate-900">{user?.name}</strong>{" "}
          ({user?.email || user?.phone})
        </p>
      </div>

      {/* Tab Bar Horizontal Penuh Ber-Underline */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav className="flex items-center gap-1 sm:gap-2 min-w-max" aria-label="Menu Dashboard RT">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-12 inline-flex items-center gap-2 px-4 text-sm sm:text-base font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-emerald-700 text-emerald-800"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-600 text-white text-xs font-bold inline-flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Konten Tab Aktif (masing-masing membawa ringkasan metriknya sendiri) */}
      {activeTab === "reports" && (
        <AdminReportsTab
          reports={reports}
          categories={categories}
          stats={stats}
          loading={loading}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          visibilityFilter={visibilityFilter}
          setVisibilityFilter={setVisibilityFilter}
          channelFilter={channelFilter}
          setChannelFilter={setChannelFilter}
          onRefresh={loadDashboardData}
        />
      )}

      {activeTab === "families" && (
        <AdminFamiliesTab onStatsUpdate={setFamilyStats} />
      )}

      {activeTab === "activities" && <AdminActivitiesTab reports={reports} />}

      {activeTab === "categories" && (
        <AdminCategoriesTab categories={categories} onRefresh={loadDashboardData} />
      )}

      {activeTab === "settings" && <AdminSettingsTab />}
    </div>
  );
}
