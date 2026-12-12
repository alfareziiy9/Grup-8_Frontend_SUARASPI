import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  EyeOff,
  Info,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  ThumbsUp,
  Users,
  FileBadge2,
  CalendarDays,
  Lock,
  Megaphone,
  Plus,
  Minus,
  Sparkles
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDateTime,
  formatKelurahanShort,
  formatRelativeTime,
  STATUS_CONFIG
} from "../../utils/formatters";
import { ReportDetailModal } from "../reports/ReportDetailModal";
import { Reveal, Stagger, StaggerItem, CountUp } from "../../components/ui/Motion";
import { swrCache } from "../../utils/swrCache";

const THREE_STEPS = [
  {
    num: "01",
    title: "Sampaikan",
    desc: "Tuliskan keluhan atau usulan lewat formulir sederhana. Lampirkan foto lokasi bila ada, atau kirim secara anonim.",
    icon: Send
  },
  {
    num: "02",
    title: "Dipantau",
    desc: "Dapatkan nomor tiket unik untuk memantau status disposisi pengurus secara terbuka dan real-time.",
    icon: Bell
  },
  {
    num: "03",
    title: "Ditindaklanjuti",
    desc: "Pengurus RT bersama warga menyelesaikan kendala dan mengunggah bukti nyata penyelesaiannya.",
    icon: CheckCircle2
  }
];

const FAQS = [
  {
    q: "Apakah menyampaikan laporan dikenakan biaya?",
    a: "Tidak. Seluruh layanan SuaraSPI sepenuhnya gratis untuk warga RT 14 / RW 13."
  },
  {
    q: "Bisakah saya melapor tanpa mencantumkan nama?",
    a: "Bisa. Tersedia opsi anonim. Identitas Anda tidak akan ditampilkan ke publik dan dijaga kerahasiaannya oleh pengurus."
  },
  {
    q: "Bagaimana cara memantau laporan yang sudah saya kirim?",
    a: "Setiap laporan memperoleh nomor tiket unik. Gunakan menu Lacak untuk melihat perkembangan status secara transparan."
  },
  {
    q: "Siapa yang menindaklanjuti laporan saya?",
    a: "Pengurus RT memverifikasi lalu mendisposisikan laporan ke pihak terkait, dan mengunggah bukti penyelesaian ke sistem."
  }
];

function FaqItem({ item, isOpen, onToggle }) {
  return (
    <div className="bg-white border border-[#ece7dd] rounded-2xl overflow-hidden shadow-soft">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 text-left px-5 sm:px-6 py-4 sm:py-5 cursor-pointer"
        aria-expanded={isOpen}
      >
        <span className="text-base font-bold text-[#17211c]">{item.q}</span>
        <span
          className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
            isOpen ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"
          }`}
        >
          {isOpen ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="px-5 sm:px-6 pb-5 text-sm sm:text-base text-[#5b6a62] leading-relaxed">
              {item.a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function HomePage({ navigate }) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const userScope = user?.id || "guest";
  const [recentReports, setRecentReports] = useState(
    () => swrCache.get(`reports:home:${userScope}`)?.recentReports || []
  );
  const [featuredReport, setFeaturedReport] = useState(() => {
    const cached = swrCache.get(`reports:home:${userScope}`);
    return cached?.featuredReport || cached?.recentReports?.[0] || null;
  });
  const [stats, setStats] = useState(
    () => swrCache.get(`reports:home:${userScope}`)?.stats || null
  );
  const [loading, setLoading] = useState(() => !swrCache.get(`reports:home:${userScope}`));
  const [selectedReport, setSelectedReport] = useState(null);
  const [upvotingId, setUpvotingId] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const cacheKey = `reports:home:${userScope}`;
    const cached = swrCache.get(cacheKey);

    if (cached) {
      setRecentReports(cached.recentReports || []);
      setFeaturedReport(cached.featuredReport || cached.recentReports?.[0] || null);
      if (cached.stats) setStats(cached.stats);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const loadOverview = async () => {
      try {
        const [reportsResult, statsResult] = await Promise.allSettled([
          reportService.getAll({ limit: 3, sort: "newest" }),
          reportService.getStats()
        ]);
        if (cancelled) return;

        let nextRecent = cached?.recentReports || [];
        let nextFeatured = cached?.featuredReport || nextRecent[0] || null;
        let nextStats = cached?.stats || null;

        if (reportsResult.status === "fulfilled") {
          nextRecent = reportsResult.value?.data || [];
          nextFeatured = nextRecent[0] || null;
          setRecentReports(nextRecent);
          setFeaturedReport(nextFeatured);
        } else {
          console.warn("Gagal memuat ringkasan beranda:", reportsResult.reason?.message);
        }

        if (statsResult.status === "fulfilled") {
          nextStats = statsResult.value?.data || null;
          setStats(nextStats);
        }

        if (reportsResult.status === "fulfilled" || statsResult.status === "fulfilled") {
          swrCache.set(cacheKey, {
            recentReports: nextRecent,
            featuredReport: nextFeatured,
            stats: nextStats
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      cancelled = true;
    };
  }, [userScope]);

  const handleUpvote = async (e, reportId) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast("Silakan login terlebih dahulu untuk mendukung aspirasi.", "info");
      navigate("login");
      return;
    }
    if (upvotingId) return;
    setUpvotingId(reportId);
    try {
      const res = await reportService.upvote(reportId);
      const nextUpvotes = res.data.upvotes;
      const nextUpvoted = Boolean(res.data.upvoted);
      setRecentReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, upvotes: nextUpvotes, upvoted_by_me: nextUpvoted } : r
        )
      );
      setFeaturedReport((prev) =>
        prev && prev.id === reportId
          ? { ...prev, upvotes: nextUpvotes, upvoted_by_me: nextUpvoted }
          : prev
      );
      showToast(
        nextUpvoted ? "Dukungan aspirasi tercatat." : "Dukungan aspirasi dibatalkan.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Gagal menambahkan dukungan.", "error");
    } finally {
      setUpvotingId(null);
    }
  };

  const kelShort = formatKelurahanShort(profile.kelurahan);
  const preview = featuredReport || recentReports[0];
  const previewStatus = preview ? STATUS_CONFIG[preview.status] || STATUS_CONFIG.Menunggu : null;
  const previewStep = previewStatus?.stepIndex ?? 0;
  const latestResponse = preview?.responses?.[preview.responses.length - 1];
  const statsSummary = stats?.summary || stats || {};

  const EASE = [0.22, 1, 0.36, 1];

  const STAT_ITEMS = [
    { n: statsSummary.total ?? 0, label: "Aspirasi warga masuk", icon: Megaphone, suffix: "" },
    { n: statsSummary.selesai ?? 0, label: "Laporan selesai ditangani", icon: CheckCircle2, suffix: "" },
    { n: statsSummary.dalam_proses ?? statsSummary.diproses ?? 0, label: "Sedang ditindaklanjuti", icon: Clock, suffix: "" },
    { n: 100, label: "Terbuka & transparan", icon: ShieldCheck, suffix: "%" }
  ];

  const BENTO = [
    {
      span: "md:col-span-4 md:row-span-2",
      tone: "brand",
      icon: Send,
      title: "Lapor & usul dalam hitungan menit",
      desc: "Formulir ringkas untuk mengadukan fasilitas rusak, lingkungan kotor, hingga usulan kegiatan. Lampirkan foto lokasi agar pengurus cepat menindak.",
      action: () => navigate(isAdmin ? "admin" : "submit"),
      cta: isAdmin ? "Buka Dashboard" : "Mulai melapor"
    },
    { span: "md:col-span-2", tone: "plain", icon: Search, title: "Pelacakan transparan", desc: "Pantau status laporan lewat nomor tiket, kapan saja." },
    { span: "md:col-span-2", tone: "accent", icon: Lock, title: "Aman & anonim", desc: "Identitas dijaga. Bisa melapor tanpa nama." },
    { span: "md:col-span-2", tone: "plain", icon: CalendarDays, title: "Agenda & rapat RT", desc: "Jadwal kegiatan dan kehadiran dalam satu tempat." },
    { span: "md:col-span-2", tone: "plain", icon: FileBadge2, title: "Surat pengantar", desc: "Ajukan surat administrasi RT secara daring." },
    { span: "md:col-span-2", tone: "plain", icon: Users, title: "Data warga rapi", desc: "Kartu Keluarga terkelola & terverifikasi pengurus." }
  ];

  const toneClass = {
    brand: "bg-brand-600 text-white border-brand-600",
    accent: "bg-[#fdf3df] text-[#17211c] border-[#f0d59a]",
    plain: "bg-white text-[#17211c] border-[#ece7dd]"
  };

  return (
    <div className="overflow-hidden">
      {/* ============ HERO SPLIT (floating) ============ */}
      <section className="relative bg-gradient-to-b from-white to-[#f3f8f5]">
        {/* dekorasi floating halus */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-20 w-[380px] h-[380px] rounded-full bg-brand-200/40 blur-3xl"
          animate={{ y: [0, 18, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute top-40 -left-24 w-[300px] h-[300px] rounded-full bg-[#f2b24d]/15 blur-3xl"
          animate={{ y: [0, -16, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="app-container relative py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* kiri */}
          <div className="lg:col-span-6">
            <Stagger gap={0.09}>
              <StaggerItem>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e6e0d4] text-brand-700 text-xs font-semibold shadow-soft">
                  <Sparkles className="w-3.5 h-3.5 text-[#e59f24]" />
                  Portal Aspirasi &amp; Aduan {profile.rt_label} {kelShort}
                </span>
              </StaggerItem>
              <StaggerItem>
                <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#17211c]">
                  Suara Anda,
                  <span className="block text-brand-600">Aksi Nyata RT Kita.</span>
                </h1>
              </StaggerItem>
              <StaggerItem>
                <p className="mt-5 text-base sm:text-lg text-[#5b6a62] leading-relaxed max-w-xl">
                  {`Sampaikan aspirasi lingkungan, adukan fasilitas rusak, dan pantau respon pengurus ${profile.rt_label} secara terbuka dan guyub rukun.`}
                </p>
              </StaggerItem>
              <StaggerItem>
                <div className="mt-7 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  <Button variant="accent" size="lg" className="w-full sm:w-auto" onClick={() => navigate(isAdmin ? "admin" : "submit")}>
                    {isAdmin ? "Buka Dashboard RT" : "Sampaikan Suara Anda"}
                    <Send className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                  <Button variant="outline" size="lg" className="w-full sm:w-auto" onClick={() => navigate("track")}>
                    <Search className="w-5 h-5 text-brand-600" />
                    Lacak Laporan
                  </Button>
                </div>
              </StaggerItem>
              <StaggerItem>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-[#3a6358]">
                  <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-brand-600" /> 100% Bebas Biaya</span>
                  <span className="inline-flex items-center gap-1.5"><EyeOff className="w-4 h-4 text-brand-600" /> Bisa Anonim</span>
                  <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-brand-600" /> Dijamin Rahasia</span>
                </div>
              </StaggerItem>
            </Stagger>
          </div>

          {/* kanan: kartu pelacakan live yang "mengambang" */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE, delay: 0 }}
              className="relative"
            >
              {/* chip statistik mengambang */}
              <div className="hidden sm:flex absolute -top-5 -left-5 z-10 items-center gap-2.5 bg-white rounded-2xl border border-[#ece7dd] shadow-soft-md px-4 py-3">
                <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 inline-flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
                <div className="leading-tight">
                  <div className="text-lg font-extrabold text-[#17211c]">
                    <CountUp value={statsSummary.selesai ?? 0} />
                  </div>
                  <div className="text-[11px] text-[#5b6a62] font-medium">Laporan selesai</div>
                </div>
              </div>

              <div
                onClick={() => preview && setSelectedReport(preview)}
                className={`bg-white border border-[#ece7dd] rounded-[24px] p-6 shadow-soft-lg space-y-5 ${
                  preview ? "cursor-pointer" : ""
                }`}
              >
                {loading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-36 w-full" />
                  </div>
                ) : preview ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                          Pelacakan Langsung Publik
                        </div>
                        <h2 className="text-base font-bold text-[#17211c] leading-snug pt-1">
                          <span className="whitespace-nowrap">Laporan #{preview.tracking_code}:</span>{" "}
                          {preview.title}
                        </h2>
                      </div>
                      <Badge variant={previewStatus.variant}>{preview.status}</Badge>
                    </div>

                    <div className="space-y-4">
                      {[
                        { label: "Laporan Diterima oleh Sistem", sub: formatDateTime(preview.created_at), done: previewStep >= 0 },
                        { label: `Diverifikasi Pengurus ${profile.rt_label.split(" ")[0] || "RT"}`, sub: previewStep >= 1 ? "Sudah diverifikasi pengurus" : "Menunggu verifikasi", done: previewStep >= 1 },
                        { label: preview.assigned_party ? `Tindak Lanjut: ${preview.assigned_party}` : "Kerja Bakti & Pengecekan Lapangan", sub: previewStep >= 2 ? "Dalam penanganan aktif" : "Belum dijadwalkan", active: previewStep === 2 && preview.status !== "Selesai", done: previewStep > 2 },
                        { label: preview.status === "Ditolak" ? "Laporan Ditolak" : "Selesai & Laporan Penutupan", sub: preview.resolved_at ? formatDateTime(preview.resolved_at) : "Menunggu penyelesaian teknis", done: previewStep >= 3 }
                      ].map((st, idx, arr) => (
                        <div key={idx} className="relative pl-8">
                          {idx < arr.length - 1 && <div className="absolute left-[11px] top-6 -bottom-4 w-0.5 bg-[#e6e0d4]" />}
                          <span className={`absolute left-0 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border ${st.done ? "bg-brand-600 border-brand-600 text-white" : st.active ? "bg-[#e59f24] border-[#e59f24] text-[#1b241f]" : "bg-brand-50 border-[#e6e0d4] text-[#9aa79e]"}`}>
                            {st.done ? <Check className="w-3.5 h-3.5" /> : st.active ? <Clock className="w-3.5 h-3.5" /> : <span className="w-2 h-2 rounded-full bg-current" />}
                          </span>
                          <div className={`text-xs font-bold leading-snug ${st.done || st.active ? "text-[#17211c]" : "text-[#9aa79e]"}`}>{st.label}</div>
                          <div className="text-[11px] text-[#78867d] mt-0.5">{st.sub}</div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#eef8f4] border border-[#e6e0d4] rounded-2xl p-3.5 flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed text-[#245449]">
                        <div className="font-bold text-brand-700 mb-0.5">Catatan {profile.ketua_rt_name || "Ketua RT"}:</div>
                        <p className="line-clamp-3">&ldquo;{preview.final_decision || preview.latest_response || latestResponse?.response || preview.description}&rdquo;</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center space-y-4">
                    <span className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 inline-flex items-center justify-center mx-auto">
                      <Megaphone className="w-7 h-7" />
                    </span>
                    <p className="text-sm text-[#5b6a62]">Belum ada laporan publik yang masuk. Jadilah warga pertama yang menyampaikan aspirasi!</p>
                    <Button size="md" onClick={() => navigate("submit")}>Buat Laporan Sekarang <ArrowRight className="w-4 h-4" /></Button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============ STATISTIK ANGKA BESAR ============ */}
      <section className="bg-white border-y border-[#ece7dd] py-12">
        <Stagger className="app-container grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {STAT_ITEMS.map((s) => {
            const Icon = s.icon;
            return (
              <StaggerItem key={s.label} className="text-center sm:text-left">
                <span className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 inline-flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#17211c]">
                  <CountUp value={s.n} suffix={s.suffix} />
                </div>
                <div className="mt-1 text-sm text-[#5b6a62] font-medium">{s.label}</div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* ============ BENTO FITUR ============ */}
      <section className="bg-[#f6f4ef] py-16">
        <div className="app-container space-y-10">
          <Reveal className="max-w-2xl">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold tracking-wider uppercase">Satu portal, semua layanan</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">Semua kebutuhan warga, dalam satu tempat yang tenang.</h2>
            <p className="mt-3 text-base text-[#5b6a62]">Dirancang sederhana dan ramah untuk semua usia, dari yang muda hingga 60+.</p>
          </Reveal>

          <Stagger className="grid grid-cols-1 md:grid-cols-6 auto-rows-[1fr] gap-4 sm:gap-5">
            {BENTO.map((b) => {
              const Icon = b.icon;
              const isBrand = b.tone === "brand";
              return (
                <StaggerItem key={b.title} className={b.span}>
                  <div className={`lift-on-hover motion-ease h-full rounded-3xl border p-6 sm:p-7 shadow-soft hover:shadow-soft-md flex flex-col ${toneClass[b.tone]}`}>
                    <span className={`w-12 h-12 rounded-2xl inline-flex items-center justify-center ${isBrand ? "bg-white/15 text-white" : "bg-brand-50 text-brand-600"}`}>
                      <Icon className="w-6 h-6" />
                    </span>
                    <h3 className={`mt-4 font-extrabold tracking-tight ${isBrand ? "text-2xl" : "text-lg"}`}>{b.title}</h3>
                    <p className={`mt-2 leading-relaxed ${isBrand ? "text-white/85 text-base max-w-sm" : "text-sm text-[#5b6a62]"}`}>{b.desc}</p>
                    {b.action && (
                      <button type="button" onClick={b.action} className="group mt-auto pt-5 inline-flex items-center gap-2 text-sm font-bold text-white cursor-pointer">
                        {b.cta} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </button>
                    )}
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* ============ CARA KERJA — TIMELINE STEPPER ============ */}
      <section className="bg-white py-16">
        <div className="app-container space-y-12">
          <Reveal className="text-center max-w-xl mx-auto space-y-3">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold tracking-wider uppercase">Mudah &amp; Transparan</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">Tiga langkah, tuntas bersama.</h2>
            <p className="text-base text-[#5b6a62]">Sampaikan kendala {profile.rt_label} {kelShort} kapan saja tanpa prosedur berbelit.</p>
          </Reveal>

          <div className="relative">
            {/* garis penghubung */}
            <div className="hidden md:block absolute top-7 left-[16.6%] right-[16.6%] h-0.5 bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200" />
            <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-6">
              {THREE_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <StaggerItem key={step.num} className="relative text-center px-2">
                    <div className="relative z-10 mx-auto w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-soft-md">
                      <Icon className="w-6 h-6" />
                      <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#e59f24] text-[#1b241f] text-xs font-extrabold flex items-center justify-center border-2 border-white">{step.num}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-extrabold text-[#17211c]">{step.title}</h3>
                    <p className="mt-2 text-sm text-[#5b6a62] leading-relaxed max-w-xs mx-auto">{step.desc}</p>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </div>
      </section>

      {/* ============ ASPIRASI TERBARU (data) ============ */}
      <section className="bg-[#f6f4ef] py-16">
        <div className="app-container space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <Reveal className="space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-brand-700">Kontribusi Warga</div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">Aspirasi terbaru warga</h2>
              <p className="text-base text-[#5b6a62]">Partisipasi aktif warga {profile.rt_label} {kelShort} demi lingkungan yang bersih, aman, dan nyaman.</p>
            </Reveal>
            <button type="button" onClick={() => navigate("reports")} className="group inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline underline-offset-4 cursor-pointer shrink-0">
              Lihat Semua Aspirasi <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : recentReports.length === 0 ? (
            <div className="bg-white border border-[#ece7dd] rounded-3xl p-12 text-center space-y-3 shadow-soft">
              <span className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 inline-flex items-center justify-center mx-auto">
                <Megaphone className="w-7 h-7" />
              </span>
              <p className="text-sm text-[#5b6a62]">Belum ada aspirasi publik yang tercatat.</p>
              <Button size="md" onClick={() => navigate("submit")}>Jadi yang pertama melapor <ArrowRight className="w-4 h-4" /></Button>
            </div>
          ) : (
            <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentReports.slice(0, 3).map((report) => {
                const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
                const isUpvoted = Boolean(report.upvoted_by_me);
                return (
                  <StaggerItem key={report.id}>
                    <article
                      onClick={() => setSelectedReport(report)}
                      className="lift-on-hover motion-ease h-full bg-white border border-[#ece7dd] hover:border-[#8fd4bd] rounded-3xl p-6 flex flex-col justify-between gap-5 cursor-pointer shadow-soft hover:shadow-soft-md"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="neutral">{report.category_name || "Umum"}</Badge>
                          <Badge variant={statusMeta.variant}>{report.status}</Badge>
                        </div>
                        <div className="text-xs font-medium text-[#78867d]">
                          <span className="font-mono font-semibold">{report.tracking_code}</span> • {formatRelativeTime(report.created_at)}
                        </div>
                        <h3 className="text-base font-extrabold text-[#17211c] leading-snug line-clamp-2">{report.title}</h3>
                        <p className="text-sm text-[#5b6a62] line-clamp-2 leading-relaxed">{report.description}</p>
                        <div className="flex items-center gap-1.5 text-xs text-[#78867d] pt-1">
                          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                          <span className="truncate">{report.location}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-pressed={isUpvoted}
                        disabled={upvotingId === report.id}
                        onClick={(e) => handleUpvote(e, report.id)}
                        className={`w-full min-h-11 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          isUpvoted ? "bg-brand-100 border-brand-600 text-brand-700" : "bg-white border-[#e6e0d4] text-[#245449] hover:bg-[#eef8f4] hover:border-brand-600/40"
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5 text-brand-600" fill={isUpvoted ? "currentColor" : "none"} />
                        <span>{report.upvotes || 0} Warga Mendukung</span>
                      </button>
                    </article>
                  </StaggerItem>
                );
              })}
            </Stagger>
          )}
        </div>
      </section>

      {/* ============ FAQ ACCORDION ============ */}
      <section className="bg-white py-16">
        <div className="app-container grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold tracking-wider uppercase">Pertanyaan Umum</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#17211c] tracking-tight">Hal yang sering ditanyakan warga.</h2>
            <p className="mt-3 text-base text-[#5b6a62]">Belum menemukan jawaban? Hubungi sekretariat RT melalui kontak di bawah halaman.</p>
          </Reveal>
          <div className="lg:col-span-8 space-y-3">
            {FAQS.map((item, i) => (
              <FaqItem key={i} item={item} isOpen={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? -1 : i)} />
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA BANNER PENUTUP ============ */}
      <section className="bg-white pb-16">
        <div className="app-container">
          <Reveal className="relative overflow-hidden rounded-[28px] bg-brand-700 text-white px-7 sm:px-12 py-12 sm:py-14">
            <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Siap menyuarakan lingkungan Anda?</h2>
              <p className="mt-3 text-white/85 text-base sm:text-lg">Gabung bersama warga {profile.rt_label} {kelShort} membangun lingkungan yang bersih, aman, dan guyub. Gratis dan mudah.</p>
              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Button variant="accent" size="lg" className="w-full sm:w-auto" onClick={() => navigate(isAdmin ? "admin" : "submit")}>
                  {isAdmin ? "Buka Dashboard RT" : "Sampaikan Sekarang"} <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
                </Button>
                {!isAuthenticated && (
                  <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white/0 text-white border-white/40 hover:bg-white/10 hover:border-white/60" onClick={() => navigate("login")}>
                    Masuk / Daftar
                  </Button>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <ReportDetailModal
        reportId={selectedReport?.id}
        initialReport={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        onRequireLogin={() => {
          setSelectedReport(null);
          navigate("login");
        }}
        onUpvoteSuccess={(id, upvotes, upvoted) => {
          setRecentReports((prev) =>
            prev.map((r) => (r.id === id ? { ...r, upvotes, upvoted_by_me: upvoted } : r))
          );
          setFeaturedReport((prev) =>
            prev && prev.id === id ? { ...prev, upvotes, upvoted_by_me: upvoted } : prev
          );
        }}
      />
    </div>
  );
}
