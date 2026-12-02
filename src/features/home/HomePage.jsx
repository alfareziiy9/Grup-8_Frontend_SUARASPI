import { useEffect, useState } from "react";
import { ArrowRight, Calendar, MapPin, Search, ThumbsUp } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { activityService } from "../../services/activityService";
import { useRtProfile } from "../../context/RtProfileContext";
import {
  formatDate,
  formatDateTime,
  STATUS_CONFIG,
  ACTIVITY_TYPE_CONFIG
} from "../../utils/formatters";
import { ReportDetailModal } from "../reports/ReportDetailModal";

const WORKFLOW_STEPS = [
  {
    num: "1",
    title: "Kirim Laporan / Surat",
    desc: "Sampaikan keluhan lingkungan atau ajukan surat pengantar pribadi."
  },
  {
    num: "2",
    title: "Terima Kode Tiket",
    desc: "Semua laporan dari Web, WA, maupun rapat tercatat dengan kode unik."
  },
  {
    num: "3",
    title: "Ditindaklanjuti RT",
    desc: "Ketua RT memverifikasi dan meneruskan ke pihak penangan terkait."
  },
  {
    num: "4",
    title: "Keputusan Transparan",
    desc: "Hasil akhir diumumkan terbuka di portal dan notifikasi akun warga."
  }
];

export function HomePage({ navigate }) {
  const { profile } = useRtProfile();
  const [stats, setStats] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketInput, setTicketInput] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    const loadOverview = async () => {
      setLoading(true);
      try {
        const [statsRes, reportsRes, activitiesRes] = await Promise.all([
          reportService.getStats(),
          reportService.getAll({ limit: 4, sort: "newest" }),
          activityService.getAll({ limit: 3 })
        ]);
        setStats(statsRes.data);
        setRecentReports(reportsRes.data || []);
        setActivities(activitiesRes.data || []);
      } catch (err) {
        console.warn("Gagal memuat ringkasan beranda:", err.message);
      } finally {
        setLoading(false);
      }
    };
    loadOverview();
  }, []);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    if (!ticketInput.trim()) return;
    navigate("track", { code: ticketInput.trim().toUpperCase() });
  };

  const summary = stats?.summary || { total: 0, dalam_proses: 0, diproses: 0, selesai: 0 };
  const inProgressCount = summary.dalam_proses ?? summary.diproses ?? 0;

  return (
    <div className="pb-14">
      {/* HERO SECTION — Foto Aerial + Overlay Hijau Gelap Bersih */}
      <section className="relative overflow-hidden bg-emerald-950 text-white border-b border-emerald-900">
        <img
          src="/images/hero-bg.webp"
          alt={`Lingkungan ${profile.rt_label} ${profile.kelurahan}`}
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-emerald-950/80 pointer-events-none" />

        <div className="app-container py-12 lg:py-16 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Hero Left */}
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-white">
              Layanan Aspirasi &amp; Administrasi Warga{" "}
              <span className="whitespace-nowrap">{profile.rt_label}</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Sampaikan keluhan lingkungan, pantau tindak lanjut pengurus ({profile.ketua_rt_name}),
              ikuti jadwal rapat RT, dan kelola data keluarga dalam satu pintu.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                onClick={() => navigate("submit")}
                className="bg-white! text-emerald-950! border-white! hover:bg-emerald-50!"
              >
                Kirim Laporan / Surat
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("reports")}
                className="bg-transparent! text-white! border-white/60! hover:bg-white/10! hover:border-white!"
              >
                Pantau Laporan Publik
              </Button>
            </div>
          </div>

          {/* Hero Right: Kartu Lacak Progres Tiket Ringkas */}
          <div className="lg:col-span-5">
            <div className="bg-white text-slate-900 rounded-lg p-5 sm:p-6 border border-slate-200 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Lacak Progres Tiket</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Cek perkembangan laporan lingkungan maupun surat pengantar pribadi Anda.
                </p>
              </div>

              <form onSubmit={handleQuickTrack} className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="hero-ticket-code" className="sr-only">
                  Masukkan kode tiket
                </label>
                <input
                  id="hero-ticket-code"
                  type="text"
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value)}
                  placeholder="Contoh: ASP-2026-0001"
                  className="flex-1 min-h-11 px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 uppercase font-mono"
                />
                <Button type="submit" size="md" className="shrink-0">
                  <Search className="w-4 h-4" />
                  Lacak
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <div className="app-container pt-8 space-y-8">
        {/* STRIP 3 ANGKA STATISTIK TRANSPARANSI */}
        <section
          aria-label="Ringkasan statistik laporan publik"
          className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
        >
          <div className="px-6 py-4 flex items-baseline justify-between sm:block">
            <div className="text-sm font-medium text-slate-600">Laporan Lingkungan Publik</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 sm:mt-1">
              {loading ? "-" : summary.total}
            </div>
          </div>
          <div className="px-6 py-4 flex items-baseline justify-between sm:block">
            <div className="text-sm font-medium text-slate-600">Sedang Diproses / Diteruskan</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 sm:mt-1">
              {loading ? "-" : inProgressCount}
            </div>
          </div>
          <div className="px-6 py-4 flex items-baseline justify-between sm:block">
            <div className="text-sm font-medium text-slate-600">Selesai Ditangani</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 sm:mt-1">
              {loading ? "-" : summary.selesai}
            </div>
          </div>
        </section>

        {/* STRIP ALUR KERJA RINGKAS (4 LANGKAH KOMPAK) */}
        <section
          aria-label="Alur layanan warga"
          className="bg-white border border-slate-200 rounded-lg p-5 sm:px-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.num} className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-extrabold inline-flex items-center justify-center shrink-0 mt-0.5">
                  {item.num}
                </span>
                <div className="space-y-0.5">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-snug">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* LAPORAN LINGKUNGAN TERBARU & AGENDA RAPAT RT (2 KOLOM DATAR DIVIDE-Y) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom Kiri: Laporan Lingkungan Terbaru */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Laporan Lingkungan Terbaru
              </h2>
              <button
                type="button"
                onClick={() => navigate("reports")}
                className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              >
                Semua Laporan
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : recentReports.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-base text-slate-600">
                Belum ada laporan publik yang masuk.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {recentReports.map((report) => {
                  const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
                  return (
                    <article
                      key={report.id}
                      onClick={() => setSelectedReport(report)}
                      className="p-5 hover:bg-emerald-50/30 transition-colors cursor-pointer space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-mono font-bold text-emerald-800">
                            {report.tracking_code}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-600 font-medium">
                            {report.category_name}
                          </span>
                        </div>
                        <Badge variant={statusMeta.variant}>{report.status}</Badge>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {report.title}
                      </h3>

                      <p className="text-sm sm:text-base text-slate-700 line-clamp-2 leading-relaxed">
                        {report.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm text-slate-600">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                            {report.location}
                          </span>
                          <span>{formatDate(report.created_at)}</span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <ThumbsUp className="w-4 h-4 text-emerald-700" />
                            {report.upvotes || 0}
                          </span>
                          <span className="font-semibold text-emerald-800">
                            Lihat Detail →
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Agenda Rapat & Kegiatan RT */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Agenda Rapat &amp; Kegiatan RT
              </h2>
              <button
                type="button"
                onClick={() => navigate("activities")}
                className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer"
              >
                Lihat Semua
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : activities.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-6 text-base text-slate-600">
                Belum ada jadwal rapat atau kegiatan yang dipublikasikan.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {activities.map((act) => {
                  const typeMeta =
                    ACTIVITY_TYPE_CONFIG[act.activity_type] || ACTIVITY_TYPE_CONFIG.kegiatan;
                  return (
                    <article
                      key={act.id}
                      onClick={() => navigate("activities")}
                      className="p-5 hover:bg-emerald-50/30 transition-colors cursor-pointer space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <Badge variant={typeMeta.variant}>{typeMeta.short}</Badge>
                        <span className="font-medium text-slate-600">{act.status}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {act.title}
                      </h3>
                      <div className="space-y-1 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{formatDateTime(act.event_date)}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                          <span>{act.location}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Tautan Ringkas Portal Data KK */}
            <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-700 rounded-lg p-5 space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                Data Kartu Keluarga (KK) &amp; Surat Pengantar
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Masuk ke Portal Warga untuk mengecek data keluarga Anda atau mengajukan surat pengantar pribadi.
              </p>
              <div className="pt-1">
                <Button variant="outline" size="sm" onClick={() => navigate("portal")}>
                  Buka Portal Warga
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <ReportDetailModal
        reportId={selectedReport?.id}
        initialReport={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        onUpvoteSuccess={(id, upvotes) => {
          setRecentReports((prev) => prev.map((r) => (r.id === id ? { ...r, upvotes } : r)));
        }}
      />
    </div>
  );
}
