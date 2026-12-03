import { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Download,
  ExternalLink,
  Forward,
  Hourglass,
  MapPin,
  Paperclip,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  User
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { ReportBeforeAfterGallery } from "../../components/reports/ReportBeforeAfterGallery";
import { reportService } from "../../services/reportService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDateTime,
  formatFileSize,
  formatKelurahanShort,
  STATUS_CONFIG
} from "../../utils/formatters";
import { buildReportWhatsAppMessage, openWhatsAppShare } from "../../utils/whatsapp";

export function TrackReportPage({ initialCode = "", navigate }) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [code, setCode] = useState(initialCode);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [loadingAttachmentKey, setLoadingAttachmentKey] = useState("");

  const performTrack = useCallback(async (targetCode) => {
    const clean = targetCode.trim().replace(/^#/, "");
    if (!clean) return;
    setLoading(true);
    setErrorMsg("");
    setHasSearched(true);
    try {
      const res = await reportService.trackByCode(clean);
      setReport(res.data);
    } catch (err) {
      setReport(null);
      setErrorMsg(err.message || "Kode tiket tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      performTrack(initialCode);
    }
  }, [initialCode, performTrack]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performTrack(code);
  };

  const handleOpenAttachment = async (responseId, download = false) => {
    if (!report?.tracking_code) return;
    const key = `${responseId}-${download ? "dl" : "view"}`;
    setLoadingAttachmentKey(key);
    try {
      const res = await reportService.getAttachmentUrlByCode(
        report.tracking_code,
        responseId,
        download
      );
      if (res?.data?.url) {
        window.open(res.data.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(err.message || "Gagal membuka lampiran.", "error");
    } finally {
      setLoadingAttachmentKey("");
    }
  };

  const kelShort = formatKelurahanShort(profile.kelurahan);
  const statusMeta = report ? STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu : null;
  const currentStep = statusMeta?.stepIndex ?? 0;
  const responses = report?.responses || [];
  const latestResponse = responses[responses.length - 1];

  return (
    <div className="app-container py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0f261f] tracking-tight">
          Lacak Status Laporan Warga
        </h1>
        <p className="text-sm sm:text-base text-[#526a61] max-w-2xl">
          {`Pantau perkembangan tindak lanjut pengaduan dan aspirasi secara transparan di ${profile.rt_label} ${kelShort}.`}
        </p>
      </div>

      {/* Search Card */}
      <Card className="p-3 sm:p-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="track-code-input" className="sr-only">
              Kode Tiket Laporan
            </label>
            <Search className="w-5 h-5 text-[#526a61] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="track-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: ASP-2026-0001"
              className="w-full h-12 pl-11 pr-4 text-base font-mono uppercase placeholder:normal-case placeholder:font-sans bg-[#f0f8f4] border border-[#dceae2] rounded-xl text-[#0f261f] placeholder:text-[#7a968b] focus:outline-none focus:bg-white focus:border-[#0b4d36]"
            />
          </div>
          <Button type="submit" size="lg" loading={loading} className="h-12 shrink-0">
            <Search className="w-4 h-4" />
            Cari Laporan
          </Button>
        </form>
      </Card>

      {loading && <Skeleton className="h-80 w-full" />}

      {!loading && errorMsg && (
        <Card className="p-6 border-l-4 border-l-rose-700 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0f261f]">{errorMsg}</h2>
              <p className="text-sm text-[#526a61]">
                Periksa kembali penulisan kode tiket Anda atau lihat daftar laporan lingkungan publik.
              </p>
            </div>
          </div>
          <div>
            <Button variant="outline" size="sm" onClick={() => navigate("reports")}>
              Lihat Papan Aspirasi Publik
            </Button>
          </div>
        </Card>
      )}

      {!loading && hasSearched && report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI: Ringkasan Tiket, Deskripsi, Foto & Share WA */}
          <Card className="lg:col-span-5 lg:sticky lg:top-24 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="neutral">{report.category_name || "Infrastruktur Lingkungan"}</Badge>
              <Badge variant={statusMeta.variant}>
                <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
                {report.status}
              </Badge>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-mono font-semibold text-[#6b857a]">
                Tiket #{report.tracking_code}
              </div>
              <h2 className="text-xl font-extrabold text-[#0f261f] leading-snug">
                {report.title}
              </h2>
            </div>

            {/* Kotak Info Meta */}
            <div className="bg-[#f3faf6] border border-[#dceae2] rounded-xl p-4 space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[#0b4d36] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-medium text-[#6b857a]">Waktu Lapor</div>
                  <div className="font-bold text-[#0f261f]">{formatDateTime(report.created_at)}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0b4d36] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-medium text-[#6b857a]">Lokasi</div>
                  <div className="font-bold text-[#0f261f]">{report.location}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Forward className="w-4 h-4 text-[#0b4d36] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-medium text-[#6b857a]">Diteruskan ke</div>
                  <div className="font-bold text-[#0b4d36]">
                    {report.assigned_party || `Pengurus ${profile.rt_label}`}
                  </div>
                </div>
              </div>
            </div>

            {/* Deskripsi Masalah */}
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6b857a]">
                DESKRIPSI MASALAH
              </div>
              <div className="bg-[#f3faf6] border border-[#dceae2] rounded-xl p-4 text-sm text-[#244237] leading-relaxed">
                &ldquo;{report.description}&rdquo;
              </div>
            </div>

            {/* Lampiran Foto Lapangan */}
            {(report.photos || []).length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6b857a]">
                  LAMPIRAN FOTO LAPANGAN
                </div>
                <ReportBeforeAfterGallery
                  trackingCode={report.tracking_code}
                  photos={report.photos || []}
                />
              </div>
            )}

            {report.visibility !== "private" && (
              <Button
                className="w-full"
                onClick={() => openWhatsAppShare(buildReportWhatsAppMessage(report, profile))}
              >
                <Share2 className="w-4 h-4" />
                Bagikan ke WhatsApp
              </Button>
            )}
          </Card>

          {/* KOLOM KANAN: Alur Penanganan Laporan & Keputusan Akhir Ketua RT */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 space-y-5">
              <div>
                <h3 className="text-lg font-extrabold text-[#0f261f]">Alur Penanganan Laporan</h3>
                <p className="text-xs sm:text-sm text-[#526a61]">
                  Tahapan proses oleh Pengurus {profile.rt_label} {kelShort}.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    title: "Laporan Diterima",
                    time: formatDateTime(report.created_at),
                    desc: `Laporan telah masuk ke sistem pengaduan ${profile.portal_name || "SUARASPI"} dan terdata dalam antrean verifikasi Pengurus ${profile.rt_label}.`,
                    done: currentStep >= 0
                  },
                  {
                    title: "Diverifikasi Petugas",
                    time:
                      responses[0]?.created_at
                        ? formatDateTime(responses[0].created_at)
                        : currentStep >= 1
                          ? "Terverifikasi"
                          : "Menunggu",
                    desc: `Kelengkapan data lokasi dan foto divalidasi oleh Pengurus ${profile.rt_label}.`,
                    done: currentStep >= 1
                  },
                  {
                    title: "Sedang Diproses Lapangan",
                    time:
                      latestResponse?.created_at
                        ? formatDateTime(latestResponse.created_at)
                        : currentStep >= 2
                          ? "Berjalan"
                          : "Menunggu",
                    desc:
                      latestResponse?.response ||
                      `Pengurus ${profile.rt_label} menjadwalkan pengecekan dan penanganan tindak lanjut di lapangan.`,
                    active: currentStep === 2 && report.status !== "Selesai",
                    done: currentStep > 2
                  },
                  {
                    title:
                      report.status === "Ditolak"
                        ? "Laporan Ditolak"
                        : "Laporan Selesai & Ditutup",
                    time: report.resolved_at
                      ? formatDateTime(report.resolved_at)
                      : "Menunggu konfirmasi fisik",
                    desc:
                      report.final_decision ||
                      "Setelah perbaikan selesai, dokumentasi dan catatan akhir akan diumumkan secara terbuka di sistem ini.",
                    done: currentStep >= 3
                  }
                ].map((stage, idx, arr) => (
                  <div key={idx} className="relative pl-10">
                    {idx < arr.length - 1 && (
                      <div className="absolute left-[13px] top-10 -bottom-4 w-0.5 bg-[#dceae2]" />
                    )}
                    <span
                      className={`absolute left-0 top-3 w-7 h-7 rounded-full flex items-center justify-center border ${
                        stage.done
                          ? "bg-[#0b4d36] border-[#0b4d36] text-white"
                          : stage.active
                            ? "bg-[#e7f4ed] border-[#0b4d36] text-[#0b4d36]"
                            : "bg-[#edf4f0] border-[#dceae2] text-[#8aa398]"
                      }`}
                    >
                      {stage.done ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : stage.active ? (
                        <RefreshCw className="w-3.5 h-3.5" />
                      ) : (
                        <Hourglass className="w-3.5 h-3.5" />
                      )}
                    </span>

                    <div
                      className={`rounded-xl border p-4 space-y-2 ${
                        stage.active
                          ? "bg-[#f3faf6] border-[#0b4d36]/40"
                          : stage.done
                            ? "bg-[#f4faf7] border-[#dceae2]"
                            : "bg-[#f8fcf9] border-[#e6efe9] opacity-80"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#0f261f]">
                            {stage.title}
                          </span>
                          {stage.active && <Badge variant="warning">Tahap Aktif</Badge>}
                        </div>
                        <span className="text-xs font-medium text-[#6b857a]">{stage.time}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#436055] leading-relaxed">
                        {stage.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Kartu Keputusan Akhir / Catatan Resmi Ketua RT */}
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="neutral">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Keputusan Resmi Pengurus RT
                </Badge>
                <span className="text-xs font-medium text-[#6b857a]">
                  {formatDateTime(report.resolved_at || latestResponse?.created_at || report.updated_at)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#0b4d36] text-white flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-[#0f261f]">
                    {latestResponse?.admin_name || profile.ketua_rt_name || "Ketua RT"}
                  </div>
                  <div className="text-xs font-medium text-[#0b4d36]">
                    Pengurus {profile.rt_label} {kelShort}
                  </div>
                </div>
              </div>

              <div className="bg-[#f3faf6] border border-[#dceae2] rounded-xl p-4 text-sm text-[#244237] leading-relaxed">
                &ldquo;
                {report.final_decision ||
                  latestResponse?.response ||
                  `Laporan sedang dipantau oleh Pengurus ${profile.rt_label}.`}
                &rdquo;
              </div>

              {/* Lampiran Balasan jika ada */}
              {responses.some((r) => r.has_attachment) && (
                <div className="space-y-2 pt-1">
                  {responses
                    .filter((r) => r.has_attachment)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[#f4faf7] border border-[#dceae2] flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Paperclip className="w-4 h-4 text-[#0b4d36] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#0f261f] truncate">
                              {item.attachment_name || "Lampiran Resmi RT"}
                            </div>
                            <div className="text-[11px] text-[#6b857a]">
                              {formatFileSize(item.attachment_size)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            loading={loadingAttachmentKey === `${item.id}-view`}
                            onClick={() => handleOpenAttachment(item.id, false)}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Lihat
                          </Button>
                          <Button
                            size="sm"
                            loading={loadingAttachmentKey === `${item.id}-dl`}
                            onClick={() => handleOpenAttachment(item.id, true)}
                          >
                            <Download className="w-3.5 h-3.5" />
                            Unduh
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <div className="text-xs text-[#6b857a] flex items-center gap-1.5 pt-1 border-t border-[#ebf3ee]">
                <Clock className="w-3.5 h-3.5 text-[#0b4d36]" />
                Terverifikasi Resmi • Pengurus {profile.rt_label}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
