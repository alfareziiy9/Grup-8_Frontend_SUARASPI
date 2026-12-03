import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Paperclip,
  Share2,
  ThumbsUp
} from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ReportBeforeAfterGallery } from "./ReportBeforeAfterGallery";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { reportService } from "../../services/reportService";
import {
  formatDateTime,
  formatFileSize,
  STATUS_CONFIG
} from "../../utils/formatters";
import {
  buildReportWhatsAppMessage,
  copyTextToClipboard,
  openWhatsAppShare
} from "../../utils/whatsapp";

const PROGRESS_STEPS = [
  "Diterima",
  "Diverifikasi RT",
  "Tindak Lanjut",
  "Keputusan Akhir"
];

export function ReportDetailContent({
  report,
  loadingResponses = false,
  mode = "modal", // 'modal' | 'track'
  onUpvote,
  upvoting = false
}) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [copiedCode, setCopiedCode] = useState(false);
  const [loadingAttachmentKey, setLoadingAttachmentKey] = useState("");

  if (!report) return null;

  const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
  const currentStep = statusMeta.stepIndex ?? 0;

  const handleCopyCode = async () => {
    if (!report.tracking_code) return;
    try {
      await copyTextToClipboard(report.tracking_code);
      setCopiedCode(true);
      showToast("Kode tiket berhasil disalin.", "success");
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast("Gagal menyalin kode tiket.", "error");
    }
  };

  const handleOpenAttachment = async (responseId, download = false) => {
    const key = `${responseId}-${download ? "dl" : "view"}`;
    setLoadingAttachmentKey(key);
    try {
      const res =
        mode === "track" && report.tracking_code
          ? await reportService.getAttachmentUrlByCode(report.tracking_code, responseId, download)
          : await reportService.getAttachmentUrlById(report.id, responseId, download);
      if (res?.data?.url) {
        window.open(res.data.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(err.message || "Gagal membuka lampiran surat.", "error");
    } finally {
      setLoadingAttachmentKey("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Utama & Kode Tiket */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          {report.visibility === "private" && (
            <Badge variant="warning">
              <Lock className="w-3.5 h-3.5" />
              Surat Privat
            </Badge>
          )}
        </div>

        {report.tracking_code && (
          <button
            type="button"
            onClick={handleCopyCode}
            className="min-h-10 inline-flex items-center gap-2 px-3 rounded-md bg-slate-100 hover:bg-slate-200 text-sm font-mono font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <span>{report.tracking_code}</span>
            {copiedCode ? (
              <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-emerald-800">
                <Check className="w-3.5 h-3.5" />
                Disalin
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-slate-600">
                <Copy className="w-3.5 h-3.5" />
                Salin
              </span>
            )}
          </button>
        )}
      </div>

      {/* Tahapan Progres */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {PROGRESS_STEPS.map((label, idx) => {
          const active = idx <= currentStep;
          const isRejectedEnd = idx === 3 && report.status === "Ditolak";
          return (
            <div key={label} className="space-y-1.5">
              <div
                className={`h-2 rounded-full ${
                  isRejectedEnd
                    ? "bg-rose-600"
                    : active
                      ? "bg-emerald-700"
                      : "bg-slate-200"
                }`}
              />
              <div
                className={`text-xs sm:text-sm font-semibold leading-snug ${
                  isRejectedEnd
                    ? "text-rose-700"
                    : active
                      ? "text-slate-900"
                      : "text-slate-500"
                }`}
              >
                {idx + 1}. {isRejectedEnd ? "Ditolak" : label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Keputusan Akhir RT — diprioritaskan tampil di atas agar langsung terbaca */}
      {report.final_decision && (
        <div
          className={`p-4 rounded-md border-l-4 space-y-1.5 ${
            report.status === "Ditolak"
              ? "border-l-rose-700 bg-rose-50/70 text-rose-950"
              : "border-l-emerald-700 bg-emerald-50/70 text-emerald-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold">
              Keputusan Akhir Pengurus {profile.rt_label}
            </h4>
            {report.resolved_at && (
              <span className="text-xs font-medium text-slate-700">
                {formatDateTime(report.resolved_at)}
              </span>
            )}
          </div>
          <p className="text-sm sm:text-base leading-relaxed">{report.final_decision}</p>
        </div>
      )}

      {/* Ringkasan Informasi (GOV.UK Summary List) */}
      <dl className="border-t border-b border-slate-200 divide-y divide-slate-200 text-sm sm:text-base">
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
          <dt className="font-medium text-slate-600">Pelapor</dt>
          <dd className="sm:col-span-2 font-semibold text-slate-900">
            {report.is_anonymous ? "Warga Anonim" : report.reporter_name || "Warga"}
          </dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
          <dt className="font-medium text-slate-600">Lokasi</dt>
          <dd className="sm:col-span-2 font-semibold text-slate-900">
            {report.location || "-"}
          </dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
          <dt className="font-medium text-slate-600">Kategori &amp; Urgensi</dt>
          <dd className="sm:col-span-2 text-slate-900">
            <span className="font-semibold">{report.category_name || "Umum"}</span>
            {report.letter_type ? ` · ${report.letter_type}` : ""}
            {report.urgency ? ` · Urgensi ${report.urgency}` : ""}
          </dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
          <dt className="font-medium text-slate-600">Waktu &amp; Saluran</dt>
          <dd className="sm:col-span-2 text-slate-900">
            {formatDateTime(report.created_at)}
            {report.source_channel ? ` · Via ${report.source_channel}` : ""}
          </dd>
        </div>
        {report.assigned_party && (
          <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
            <dt className="font-medium text-slate-600">Pihak Penangan</dt>
            <dd className="sm:col-span-2 font-semibold text-emerald-800">
              {report.assigned_party}
            </dd>
          </div>
        )}
      </dl>

      {/* Uraian Laporan */}
      <div className="space-y-1.5">
        <h4 className="text-sm font-bold text-slate-900">Uraian Laporan</h4>
        <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
          {report.description}
        </p>
      </div>

      {/* Usulan Solusi Warga */}
      {report.proposed_solution && (
        <div className="border-l-4 border-slate-300 pl-4 space-y-1">
          <h4 className="text-sm font-bold text-slate-900">Usulan Solusi Pelapor</h4>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
            {report.proposed_solution}
          </p>
        </div>
      )}

      {/* Dokumentasi Foto */}
      <ReportBeforeAfterGallery
        reportId={mode === "modal" ? report.id : null}
        trackingCode={mode === "track" ? report.tracking_code : null}
        photos={report.photos || []}
      />

      {/* Aksi Dukungan & Bagikan WhatsApp (khusus laporan publik) */}
      {report.visibility !== "private" && (
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Bagikan info ke WhatsApp atau beri dukungan agar menjadi prioritas.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => openWhatsAppShare(buildReportWhatsAppMessage(report, profile))}
            >
              <Share2 className="w-4 h-4" />
              Bagikan ke WA
            </Button>
            {onUpvote && (() => {
              const isUpvoted = Boolean(report.upvoted_by_me);
              return (
                <Button
                  variant={isUpvoted ? "outline" : "primary"}
                  size="sm"
                  aria-pressed={isUpvoted}
                  loading={upvoting}
                  onClick={onUpvote}
                >
                  <ThumbsUp
                    className="w-4 h-4"
                    fill={isUpvoted ? "currentColor" : "none"}
                  />
                  {isUpvoted
                    ? `Didukung (${report.upvotes || 0})`
                    : `Dukung (${report.upvotes || 0})`}
                </Button>
              );
            })()}
          </div>
        </div>
      )}

      {/* Riwayat Tindak Lanjut Pengurus RT */}
      <div className="pt-4 border-t border-slate-200 space-y-3">
        <h4 className="text-base font-bold text-slate-900">
          Riwayat Tindak Lanjut Pengurus RT ({report.responses?.length || 0})
        </h4>

        {loadingResponses && !report.responses ? (
          <Skeleton className="h-20 w-full" />
        ) : report.responses && report.responses.length > 0 ? (
          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {report.responses.map((item) => (
              <div
                key={item.id}
                className={`py-4 space-y-2 ${
                  item.is_final_decision ? "pl-4 border-l-4 border-l-emerald-700 bg-emerald-50/30 pr-3" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-bold text-slate-900">
                    {item.admin_name || "Pengurus RT"}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.is_final_decision && <Badge variant="success">Keputusan Akhir</Badge>}
                    {item.status_after && (
                      <Badge variant={STATUS_CONFIG[item.status_after]?.variant || "neutral"}>
                        {item.status_after}
                      </Badge>
                    )}
                    <span className="text-xs sm:text-sm text-slate-600">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                </div>

                {item.assigned_party && (
                  <p className="text-sm text-emerald-800 font-medium">
                    Pihak penangan: {item.assigned_party}
                  </p>
                )}

                <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                  {item.response}
                </p>

                {item.has_attachment && (
                  <div className="mt-2 p-3.5 rounded-md bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Paperclip className="w-4 h-4 text-emerald-700 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.attachment_name || "Lampiran Surat Pengantar"}
                        </div>
                        <div className="text-xs text-slate-600">
                          {formatFileSize(item.attachment_size)}
                          {item.attachment_storage_type === "private" ? " · Dokumen Privat" : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        loading={loadingAttachmentKey === `${item.id}-view`}
                        onClick={() => handleOpenAttachment(item.id, false)}
                      >
                        <ExternalLink className="w-4 h-4" />
                        Lihat
                      </Button>
                      <Button
                        size="sm"
                        loading={loadingAttachmentKey === `${item.id}-dl`}
                        onClick={() => handleOpenAttachment(item.id, true)}
                      >
                        <Download className="w-4 h-4" />
                        Unduh
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm sm:text-base text-slate-600">
            Belum ada catatan tindak lanjut. Status laporan saat ini{" "}
            <strong className="text-slate-900">{report.status}</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
