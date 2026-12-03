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
  ThumbsUp
} from "lucide-react";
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

const THREE_STEPS = [
  {
    num: "01",
    title: "Sampaikan",
    desc: "Tuliskan keluhan atau usulan dengan formulir sederhana. Lampirkan foto lokasi jika ada.",
    footerIcon: CheckCircle2,
    footerText: "Formulir instan & opsi anonim"
  },
  {
    num: "02",
    title: "Dipantau",
    desc: "Dapatkan nomor tiket unik langsung untuk pantau status disposisi pengurus secara transparan.",
    footerIcon: Bell,
    footerText: "Notifikasi & pelacakan mandiri"
  },
  {
    num: "03",
    title: "Ditindaklanjuti",
    desc: "Pengurus RT bersama warga turun langsung menyelesaikan kendala dan mengunggah bukti nyata.",
    footerIcon: CheckCircle2,
    footerText: "Dokumentasi hasil nyata & terbuka"
  }
];

export function HomePage({ navigate }) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [recentReports, setRecentReports] = useState([]);
  const [featuredReport, setFeaturedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [upvotingId, setUpvotingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const loadOverview = async () => {
      setLoading(true);
      try {
        const reportsRes = await reportService.getAll({ limit: 3, sort: "newest" });
        const list = reportsRes.data || [];
        if (cancelled) return;
        setRecentReports(list);

        if (list[0]?.id) {
          try {
            const detailRes = await reportService.getById(list[0].id);
            if (!cancelled) setFeaturedReport(detailRes.data || list[0]);
          } catch {
            if (!cancelled) setFeaturedReport(list[0]);
          }
        }
      } catch (err) {
        console.warn("Gagal memuat ringkasan beranda:", err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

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

  return (
    <div>
      {/* BAND 1: HERO SECTION (PUTIH BERSIH) */}
      <section className="bg-white border-b border-[#dceae2]">
        <div className="app-container py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Kolom Kiri */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e7f4ed] text-[#0b4d36] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#0b4d36]" />
              Portal Aspirasi &amp; Aduan {profile.rt_label} {kelShort}
            </span>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.15] text-[#0f261f]">
              {"Suara Anda, "}
              <span className="block sm:inline text-[#0b4d36]">Aksi Nyata RT Kita.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#526a61] leading-relaxed max-w-xl">
              {`Sampaikan aspirasi lingkungan, adukan fasilitas rusak, dan pantau respon pengurus ${profile.rt_label} secara terbuka dan guyub rukun.`}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Button
                variant="accent"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => navigate(isAdmin ? "admin" : "submit")}
              >
                {isAdmin ? "Buka Dashboard RT" : "Sampaikan Suara Anda"}
                <Send className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => navigate("track")}
              >
                <Search className="w-4 h-4 text-[#0b4d36]" />
                Lacak Laporan
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs sm:text-sm font-medium text-[#3b574c]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0b4d36]" />
                100% Bebas Biaya
              </span>
              <span className="hidden sm:inline text-[#c5dbd0]">•</span>
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="w-4 h-4 text-[#0b4d36]" />
                Bisa Anonim
              </span>
              <span className="hidden sm:inline text-[#c5dbd0]">•</span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0b4d36]" />
                Dijamin Rahasia
              </span>
            </div>
          </div>

          {/* Kolom Kanan: Kartu Pelacakan Langsung Publik */}
          <div className="lg:col-span-5">
            <div
              onClick={() => preview && setSelectedReport(preview)}
              className={`bg-white border border-[#dceae2] rounded-2xl p-6 shadow-[0_6px_24px_rgba(11,77,54,0.06)] space-y-5 ${
                preview ? "cursor-pointer hover:border-[#a7cdb8] transition-colors" : ""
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
                      <div className="text-xs font-medium text-[#6b857a]">
                        Pelacakan Langsung Publik
                      </div>
                      <h2 className="text-base font-bold text-[#0f261f] leading-snug">
                        <span className="whitespace-nowrap">Laporan #{preview.tracking_code}:</span>{" "}
                        {preview.title}
                      </h2>
                    </div>
                    <Badge variant={previewStatus.variant}>{preview.status}</Badge>
                  </div>

                  {/* Mini Timeline 4 Tahap */}
                  <div className="space-y-4">
                    {[
                      {
                        label: "Laporan Diterima oleh Sistem",
                        sub: formatDateTime(preview.created_at),
                        done: previewStep >= 0
                      },
                      {
                        label: `Diverifikasi Pengurus ${profile.rt_label.split(" ")[0] || "RT"}`,
                        sub: previewStep >= 1 ? "Sudah diverifikasi pengurus" : "Menunggu verifikasi",
                        done: previewStep >= 1
                      },
                      {
                        label: preview.assigned_party
                          ? `Tindak Lanjut: ${preview.assigned_party}`
                          : "Kerja Bakti & Pengecekan Lapangan",
                        sub: previewStep >= 2 ? "Dalam penanganan aktif" : "Belum dijadwalkan",
                        active: previewStep === 2 && preview.status !== "Selesai",
                        done: previewStep > 2
                      },
                      {
                        label: preview.status === "Ditolak" ? "Laporan Ditolak" : "Selesai & Laporan Penutupan",
                        sub: preview.resolved_at
                          ? formatDateTime(preview.resolved_at)
                          : "Menunggu penyelesaian teknis",
                        done: previewStep >= 3
                      }
                    ].map((st, idx, arr) => (
                      <div key={idx} className="relative pl-8">
                        {idx < arr.length - 1 && (
                          <div className="absolute left-[11px] top-6 -bottom-4 w-0.5 bg-[#dceae2]" />
                        )}
                        <span
                          className={`absolute left-0 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border ${
                            st.done
                              ? "bg-[#0b4d36] border-[#0b4d36] text-white"
                              : st.active
                                ? "bg-[#e59f24] border-[#e59f24] text-[#142a21]"
                                : "bg-[#e7f4ed] border-[#dceae2] text-[#8aa398]"
                          }`}
                        >
                          {st.done ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : st.active ? (
                            <Clock className="w-3.5 h-3.5" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-current" />
                          )}
                        </span>
                        <div
                          className={`text-xs font-bold leading-snug ${
                            st.done || st.active ? "text-[#0f261f]" : "text-[#8aa398]"
                          }`}
                        >
                          {st.label}
                        </div>
                        <div className="text-[11px] text-[#6b857a] mt-0.5">{st.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Kotak Catatan Ketua RT */}
                  <div className="bg-[#f2faf5] border border-[#dceae2] rounded-xl p-3.5 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-[#0b4d36] shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed text-[#2a4a3d]">
                      <div className="font-bold text-[#0b4d36] mb-0.5">
                        Catatan {profile.ketua_rt_name || "Ketua RT"}:
                      </div>
                      <p className="line-clamp-3">
                        &ldquo;
                        {preview.final_decision ||
                          latestResponse?.response ||
                          preview.description}
                        &rdquo;
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <p className="text-sm text-[#526a61]">
                    Belum ada laporan publik yang masuk. Jadilah warga pertama yang menyampaikan aspirasi!
                  </p>
                  <Button size="sm" onClick={() => navigate("submit")}>
                    Buat Laporan Sekarang
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: TIGA LANGKAH MENGAWAL LINGKUNGAN RT (MINT SOFT) */}
      <section className="bg-[#ebf7f1] border-b border-[#dceae2] py-14">
        <div className="app-container space-y-10">
          <div className="text-center space-y-3 max-w-xl mx-auto">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#d6ecdf] text-[#0b4d36] text-[11px] font-bold tracking-wider uppercase">
              MUDAH &amp; TRANSPARAN
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f261f]">
              Tiga Langkah Mengawal Lingkungan RT
            </h2>
            <p className="text-sm sm:text-base text-[#526a61]">
              Sampaikan kendala lingkungan {profile.rt_label} {kelShort} kapan saja tanpa prosedur berbelit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {THREE_STEPS.map((step) => {
              const FooterIcon = step.footerIcon;
              return (
                <div
                  key={step.num}
                  className="bg-white border border-[#dceae2] rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-[0_1px_3px_rgba(11,77,54,0.04)]"
                >
                  <div className="space-y-4">
                    <span className="w-10 h-10 rounded-xl bg-[#e7f4ed] text-[#0b4d36] font-extrabold text-sm inline-flex items-center justify-center">
                      {step.num}
                    </span>
                    <div className="space-y-2">
                      <h3 className="text-lg font-extrabold text-[#0f261f]">{step.title}</h3>
                      <p className="text-sm text-[#526a61] leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#ebf3ee] flex items-center gap-2 text-xs font-medium text-[#526a61]">
                    <FooterIcon className="w-4 h-4 text-[#0b4d36] shrink-0" />
                    <span>{step.footerText}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BAND 3: ASPIRASI TERBARU WARGA (PUTIH BERSIH) */}
      <section className="bg-white py-14">
        <div className="app-container space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#0b4d36]">
                KONTRIBUSI WARGA
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f261f]">
                Aspirasi Terbaru Warga
              </h2>
              <p className="text-sm sm:text-base text-[#526a61]">
                Partisipasi aktif warga {profile.rt_label} {kelShort} demi lingkungan yang bersih, aman, dan nyaman.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("reports")}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b4d36] hover:underline underline-offset-4 cursor-pointer shrink-0"
            >
              Lihat Semua Aspirasi
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : recentReports.length === 0 ? (
            <div className="border border-[#dceae2] rounded-2xl p-10 text-center text-sm text-[#526a61]">
              Belum ada aspirasi publik yang tercatat.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentReports.slice(0, 3).map((report) => {
                const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
                const isUpvoted = Boolean(report.upvoted_by_me);
                return (
                  <article
                    key={report.id}
                    onClick={() => setSelectedReport(report)}
                    className="bg-white border border-[#dceae2] hover:border-[#9ecab3] rounded-2xl p-6 flex flex-col justify-between space-y-5 cursor-pointer transition-all shadow-[0_1px_3px_rgba(11,77,54,0.04)] hover:shadow-[0_6px_20px_rgba(11,77,54,0.08)]"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="neutral">{report.category_name || "Umum"}</Badge>
                        <Badge variant={statusMeta.variant}>{report.status}</Badge>
                      </div>

                      <div className="text-xs font-medium text-[#6b857a]">
                        <span className="font-mono font-semibold">{report.tracking_code}</span> •{" "}
                        {formatRelativeTime(report.created_at)}
                      </div>

                      <h3 className="text-base font-extrabold text-[#0f261f] leading-snug line-clamp-2">
                        {report.title}
                      </h3>

                      <p className="text-sm text-[#526a61] line-clamp-2 leading-relaxed">
                        {report.description}
                      </p>

                      <div className="flex items-center gap-1.5 text-xs text-[#6b857a] pt-1">
                        <MapPin className="w-3.5 h-3.5 text-[#0b4d36] shrink-0" />
                        <span className="truncate">{report.location}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-pressed={isUpvoted}
                      disabled={upvotingId === report.id}
                      onClick={(e) => handleUpvote(e, report.id)}
                      className={`w-full min-h-10 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        isUpvoted
                          ? "bg-[#e7f4ed] border-[#0b4d36] text-[#0b4d36]"
                          : "bg-white border-[#dceae2] text-[#2a4a3d] hover:bg-[#f4faf7] hover:border-[#0b4d36]/40"
                      }`}
                    >
                      <ThumbsUp
                        className="w-3.5 h-3.5 text-[#0b4d36]"
                        fill={isUpvoted ? "currentColor" : "none"}
                      />
                      <span>{report.upvotes || 0} Warga Mendukung</span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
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
