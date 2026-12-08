import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Paperclip,
  Plus,
  Save,
  Search,
  Share2,
  Trash2,
  Upload,
  Edit3,
  X
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { ReportBeforeAfterGallery } from "../../components/reports/ReportBeforeAfterGallery";
import { reportService } from "../../services/reportService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  LETTER_TYPE_OPTIONS,
  STATUS_CONFIG,
  getAssignedPartySuggestions
} from "../../utils/formatters";
import {
  buildReportWhatsAppMessage,
  copyTextToClipboard,
  openWhatsAppShare
} from "../../utils/whatsapp";
import { compressImageFile } from "../../utils/imageCompressor";

const FINAL_STATUSES = ["Selesai", "Ditolak"];
const SINGLE_STATUSES = ["Menunggu", "Diverifikasi", "Diteruskan", "Diproses", "Selesai", "Ditolak"];
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export function AdminReportsTab({
  reports,
  pagination,
  page = 1,
  setPage,
  categories,
  stats,
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  categoryFilter = "",
  setCategoryFilter,
  visibilityFilter,
  setVisibilityFilter,
  selectedDetailReport,
  setSelectedDetailReport,
  onRefresh
}) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeSubmitting, setIntakeSubmitting] = useState(false);
  const [intakeForm, setIntakeForm] = useState({
    source_channel: "WhatsApp",
    report_type: "lingkungan",
    letter_type: "",
    is_anonymous: false,
    reporter_name: "",
    reporter_contact: "",
    category_id: "",
    urgency: "Sedang",
    title: "",
    location: "",
    description: "",
    proposed_solution: "",
    assigned_party: ""
  });

  const [responseText, setResponseText] = useState("");
  const [responseStatus, setResponseStatus] = useState("Diverifikasi");
  const [responseParty, setResponseParty] = useState("");
  const [responseAttachment, setResponseAttachment] = useState(null);
  const [showPublicDocUpload, setShowPublicDocUpload] = useState(false);
  const [afterPhotoItems, setAfterPhotoItems] = useState([]);
  const [compressingAfter, setCompressingAfter] = useState(false);
  const [submittingResponse, setSubmittingResponse] = useState(false);
  const [loadingAttachmentKey, setLoadingAttachmentKey] = useState("");

  const [waShareReport, setWaShareReport] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    proposed_solution: "",
    location: "",
    category_id: "",
    urgency: "Sedang",
    source_channel: "Web",
    assigned_party: "",
    status: "Menunggu"
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const afterPhotoItemsRef = useRef([]);

  useEffect(() => {
    afterPhotoItemsRef.current = afterPhotoItems;
  }, [afterPhotoItems]);

  useEffect(() => {
    return () => {
      afterPhotoItemsRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const clearAfterPhotos = () => {
    setAfterPhotoItems((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
  };

  // Muat detail penuh ketika laporan dipilih untuk mode Detail Laporan (Detail-Laporan.png)
  useEffect(() => {
    if (!selectedDetailReport?.id) {
      setDetailData(null);
      return undefined;
    }

    let cancelled = false;
    clearAfterPhotos();
    setResponseText("");
    setResponseAttachment(null);
    setShowPublicDocUpload(
      selectedDetailReport.visibility === "private" ||
        selectedDetailReport.report_type === "administrasi"
    );
    setResponseParty(selectedDetailReport.assigned_party || "");
    setResponseStatus(selectedDetailReport.status || "Menunggu");

    setDetailData(selectedDetailReport);
    setLoadingDetail(true);

    reportService
      .getById(selectedDetailReport.id)
      .then((res) => {
        if (!cancelled && res?.data) {
          setDetailData(res.data);
          setResponseParty(res.data.assigned_party || "");
          setResponseStatus(res.data.status || "Menunggu");
          setShowPublicDocUpload(
            res.data.visibility === "private" || res.data.report_type === "administrasi"
          );
        }
      })
      .catch((err) => {
        if (!cancelled) showToast(err.message || "Gagal memuat detail laporan.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDetailReport, showToast]);

  const handleAfterPhotoPick = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length === 0) return;

    const remaining = 2 - afterPhotoItems.length;
    if (remaining <= 0) {
      showToast("Maksimal 2 foto hasil perbaikan per tanggapan.", "error");
      return;
    }

    setCompressingAfter(true);
    const processed = [];
    try {
      for (const rawFile of selected.slice(0, remaining)) {
        const res = await compressImageFile(rawFile);
        processed.push(res);
      }
      setAfterPhotoItems((prev) => [...prev, ...processed].slice(0, 2));
    } catch (err) {
      processed.forEach((p) => {
        if (p?.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      showToast(err.message || "Gagal memproses foto bukti penyelesaian.", "error");
    } finally {
      setCompressingAfter(false);
    }
  };

  const handleRemoveAfterPhoto = (idx) => {
    setAfterPhotoItems((prev) => {
      const removed = prev[idx];
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleAttachmentChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setResponseAttachment(null);
      return;
    }
    if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
      showToast("Format file harus PDF, JPG, PNG, atau WEBP.", "error");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast("Ukuran file maksimal 3 MB.", "error");
      e.target.value = "";
      return;
    }
    setResponseAttachment(file);
  };

  const handleInlineSave = async (e) => {
    e.preventDefault();
    if (!detailData) return;

    const trimmedNote = responseText.trim();
    const isFinal = FINAL_STATUSES.includes(responseStatus);

    if (!trimmedNote && responseStatus === detailData.status && responseParty.trim() === (detailData.assigned_party || "")) {
      showToast("Tuliskan catatan tindakan atau ubah status/penanggung jawab.", "info");
      return;
    }

    if (isFinal && trimmedNote.length < 10) {
      showToast("Penjelasan keputusan akhir minimal 10 karakter.", "error");
      return;
    }

    setSubmittingResponse(true);
    try {
      if (trimmedNote.length >= 5 || responseAttachment || afterPhotoItems.length > 0) {
        const res = await reportService.addResponse(detailData.id, {
          response: trimmedNote,
          status: responseStatus,
          assigned_party: responseParty.trim(),
          is_final_decision: isFinal,
          attachment: responseAttachment || undefined,
          after_photos: afterPhotoItems.map((p) => p.file)
        });
        if (res?.data) {
          setDetailData(res.data);
          setSelectedDetailReport(res.data);
        }
      } else {
        const res = await reportService.update(detailData.id, {
          status: responseStatus,
          assigned_party: responseParty.trim()
        });
        if (res?.data) {
          setDetailData((prev) => ({ ...prev, ...res.data }));
        }
      }
      showToast("Pembaruan tindak lanjut laporan berhasil disimpan.", "success");
      setResponseText("");
      setResponseAttachment(null);
      clearAfterPhotos();
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan perubahan.", "error");
    } finally {
      setSubmittingResponse(false);
    }
  };

  const handleOpenAttachment = async (reportId, responseId, download = false) => {
    const key = `${responseId}-${download ? "dl" : "view"}`;
    setLoadingAttachmentKey(key);
    try {
      const res = await reportService.getAttachmentUrlById(reportId, responseId, download);
      if (res?.data?.url) {
        window.open(res.data.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(err.message || "Gagal membuka lampiran.", "error");
    } finally {
      setLoadingAttachmentKey("");
    }
  };

  const handleCreateIntake = async (e) => {
    e.preventDefault();
    setIntakeSubmitting(true);
    try {
      const res = await reportService.create({
        ...intakeForm,
        category_id: intakeForm.category_id ? Number(intakeForm.category_id) : null,
        recorded_by_admin: true
      });
      showToast(`Laporan ${res.data.tracking_code} berhasil dicatat.`, "success");
      setIntakeOpen(false);
      setIntakeForm({
        source_channel: "WhatsApp",
        report_type: "lingkungan",
        letter_type: "",
        is_anonymous: false,
        reporter_name: "",
        reporter_contact: "",
        category_id: "",
        urgency: "Sedang",
        title: "",
        location: "",
        description: "",
        proposed_solution: "",
        assigned_party: ""
      });
      onRefresh();
      if (res.data?.visibility === "public") {
        setWaShareReport(res.data);
      }
    } catch (err) {
      showToast(err.message || "Gagal mencatat laporan masuk.", "error");
    } finally {
      setIntakeSubmitting(false);
    }
  };

  const openEditModal = (report) => {
    setEditTarget(report);
    setEditForm({
      title: report.title || "",
      description: report.description || "",
      proposed_solution: report.proposed_solution || "",
      location: report.location || "",
      category_id: report.category_id || "",
      urgency: report.urgency || "Sedang",
      source_channel: report.source_channel || "Web",
      assigned_party: report.assigned_party || "",
      status: report.status || "Menunggu"
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await reportService.update(editTarget.id, {
        ...editForm,
        category_id: editForm.category_id ? Number(editForm.category_id) : null
      });
      showToast("Data laporan berhasil diperbarui.", "success");
      setEditTarget(null);
      if (detailData && detailData.id === editTarget.id && res?.data) {
        setDetailData((prev) => ({ ...prev, ...res.data }));
      }
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal memperbarui laporan.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReport = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reportService.remove(deleteTarget.id);
      showToast(`Laporan ${deleteTarget.tracking_code || deleteTarget.id} dihapus.`, "success");
      if (selectedDetailReport?.id === deleteTarget.id) {
        setSelectedDetailReport(null);
      }
      setDeleteTarget(null);
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal menghapus laporan.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Kode Tiket",
      "Tanggal",
      "Visibilitas",
      "Sumber Saluran",
      "Kategori",
      "Urgensi",
      "Status",
      "Pelapor",
      "Kontak",
      "Lokasi",
      "Judul",
      "Pihak Terkait",
      "Keputusan Akhir"
    ];
    const escapeCsv = (val) => {
      const str = String(val ?? "");
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = reports.map((r) => [
      r.tracking_code,
      formatDate(r.created_at),
      r.visibility === "private" ? "Privat" : "Publik",
      r.source_channel || "Web",
      r.category_name || "",
      r.urgency || "",
      r.status || "",
      r.is_anonymous ? "Warga Anonim" : r.reporter_name || "",
      r.reporter_contact || "",
      r.location || "",
      r.title || "",
      r.assigned_party || "",
      r.final_decision || ""
    ]);
    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) => r.map(escapeCsv).join(","))
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-aspirasi-${(profile.rt_label || "rt").toLowerCase().replace(/\s+/g, "-")}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Rekap CSV berhasil diunduh.", "success");
  };

  const totalCount = pagination?.total ?? stats?.summary?.total ?? reports.length;
  const limit = pagination?.limit || 15;
  const startIdx = totalCount === 0 ? 0 : (page - 1) * limit + 1;
  const endIdx = Math.min(totalCount, (page - 1) * limit + reports.length);
  const waPreviewText = waShareReport ? buildReportWhatsAppMessage(waShareReport, profile) : "";

  const activeDetail = detailData || selectedDetailReport;

  return (
    <div className="space-y-6 max-w-6xl">
      {activeDetail ? (
        /* MODE B: INLINE DETAIL LAPORAN (Detail-Laporan.png) */
        <div className="space-y-6">
          {/* Card Header Detail */}
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="px-3 py-1 rounded-full bg-[#d9f1e9] text-[#0e7d66] font-mono font-bold">
                  #{activeDetail.tracking_code}
                </span>
                <span className="text-[#5b6a62] font-medium">
                  • {activeDetail.category_name || "Umum"}
                </span>
                {activeDetail.visibility === "private" && (
                  <Badge variant="warning">Surat Privat</Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={(STATUS_CONFIG[activeDetail.status] || STATUS_CONFIG.Menunggu).variant}>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      (STATUS_CONFIG[activeDetail.status] || STATUS_CONFIG.Menunggu).dot
                    }`}
                  />
                  {activeDetail.status}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => setWaShareReport(activeDetail)}>
                  <Share2 className="w-3.5 h-3.5" />
                  WA
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEditModal(activeDetail)}>
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger-outline"
                  onClick={() => setDeleteTarget(activeDetail)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </Button>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-[#17211c]">
              {activeDetail.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pt-4 border-t border-[#ece7dd] text-xs sm:text-sm">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78867d]">
                  LOKASI KEJADIAN
                </div>
                <div className="font-semibold text-[#17211c] mt-1">{activeDetail.location}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78867d]">
                  TANGGAL &amp; WAKTU MASUK
                </div>
                <div className="font-semibold text-[#17211c] mt-1">
                  {formatDateTime(activeDetail.created_at)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78867d]">
                  PELAPOR
                </div>
                <div className="font-semibold text-[#17211c] mt-1">
                  {activeDetail.is_anonymous ? "Warga Anonim" : activeDetail.reporter_name}
                  {activeDetail.reporter_contact ? ` (${activeDetail.reporter_contact})` : ""}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#78867d]">
                  URGENSI PENANGANAN
                </div>
                <div className="font-bold text-[#0e7d66] mt-1">{activeDetail.urgency}</div>
              </div>
            </div>
          </Card>

          {/* 2 Kolom Konten + Form Tindak Lanjut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri: Deskripsi, Foto & Riwayat Linimasa */}
            <div className="lg:col-span-7 space-y-6">
              <Card className="p-6 space-y-5">
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold text-[#17211c]">Deskripsi Masalah</h3>
                  <p className="text-sm text-[#215247] leading-relaxed whitespace-pre-line">
                    {activeDetail.description}
                  </p>
                </div>

                {activeDetail.proposed_solution && (
                  <div className="p-4 rounded-xl bg-[#eef8f4] border border-[#e6e0d4] space-y-1">
                    <div className="text-xs font-bold text-[#0e7d66]">Usulan Solusi Warga</div>
                    <p className="text-sm text-[#215247] leading-relaxed">
                      {activeDetail.proposed_solution}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-[#ece7dd]">
                  {loadingDetail && !(activeDetail.photos || []).length ? (
                    <Skeleton className="h-36 w-full" />
                  ) : (activeDetail.photos || []).length > 0 ? (
                    <ReportBeforeAfterGallery
                      reportId={activeDetail.id}
                      photos={activeDetail.photos || []}
                    />
                  ) : (
                    <div className="p-4 rounded-xl bg-[#eef8f4] border border-[#e6e0d4] text-xs text-[#78867d]">
                      Tidak ada foto bukti lapangan yang dilampirkan.
                    </div>
                  )}
                </div>
              </Card>

              {/* Riwayat Status & Linimasa Penanganan */}
              <Card className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-[#17211c]">
                    Riwayat Status &amp; Linimasa Penanganan
                  </h3>
                  <span className="text-xs font-medium text-[#78867d]">
                    Diperbarui secara otomatis
                  </span>
                </div>

                {loadingDetail && !(activeDetail.responses || []).length ? (
                  <Skeleton className="h-24 w-full" />
                ) : (
                  <div className="space-y-4">
                    {[
                      ...(activeDetail.responses || [])
                        .slice()
                        .reverse()
                        .map((resp, idx) => ({
                          key: resp.id,
                          isLatest: idx === 0,
                          title: resp.admin_name || "Pengurus RT",
                          statusAfter: resp.status_after,
                          time: formatDateTime(resp.created_at),
                          body: resp.response,
                          resp
                        })),
                      {
                        key: "received",
                        isLatest: (activeDetail.responses || []).length === 0,
                        title: "Diterima Pengurus RT",
                        statusAfter: null,
                        time: formatDateTime(activeDetail.created_at),
                        body: `Laporan masuk melalui sistem pelaporan warga ${profile.portal_name || "SUARASPI"}.`,
                        resp: null
                      }
                    ].map((entry, idx, arr) => (
                      <div key={entry.key} className="relative pl-7 space-y-1">
                        {idx < arr.length - 1 && (
                          <div className="absolute left-[9px] top-5 -bottom-4 w-0.5 bg-[#e6e0d4]" />
                        )}
                        <span
                          className={`absolute left-0 top-0.5 w-5 h-5 rounded-full flex items-center justify-center ${
                            entry.isLatest && entry.resp
                              ? "bg-[#0e7d66] text-white"
                              : "bg-[#d9f1e9] border border-[#0e7d66] text-[#0e7d66]"
                          }`}
                        >
                          {entry.isLatest && entry.resp ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          )}
                        </span>

                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-bold text-[#17211c]">{entry.title}</span>
                          {entry.statusAfter && (
                            <Badge
                              variant={
                                (STATUS_CONFIG[entry.statusAfter] || STATUS_CONFIG.Menunggu).variant
                              }
                            >
                              {entry.statusAfter}
                            </Badge>
                          )}
                          <span className="text-xs text-[#78867d]">{entry.time}</span>
                        </div>
                        <p className="text-sm text-[#3a6358] leading-relaxed">{entry.body}</p>
                        {entry.resp?.has_attachment && (
                          <div className="pt-1 flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              loading={loadingAttachmentKey === `${entry.resp.id}-view`}
                              onClick={() =>
                                handleOpenAttachment(activeDetail.id, entry.resp.id, false)
                              }
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Lihat {entry.resp.attachment_name || "Lampiran"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              loading={loadingAttachmentKey === `${entry.resp.id}-dl`}
                              onClick={() =>
                                handleOpenAttachment(activeDetail.id, entry.resp.id, true)
                              }
                            >
                              <Download className="w-3.5 h-3.5" />
                              Unduh
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Kolom Kanan: Form Tindak Lanjut & Keputusan RT */}
            <Card className="lg:col-span-5 lg:sticky lg:top-20 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#17211c]">
                  Tindak Lanjut &amp; Keputusan RT
                </h3>
                <Badge variant="neutral" className="shrink-0">
                  PENGURUS RT
                </Badge>
              </div>

              <form onSubmit={handleInlineSave} className="space-y-4">
                <Select
                  label="Status Penanganan"
                  value={responseStatus}
                  onChange={(e) => setResponseStatus(e.target.value)}
                >
                  <option value="Menunggu">Menunggu</option>
                  <option value="Diverifikasi">Diverifikasi RT</option>
                  <option value="Diteruskan">Diteruskan ke Pihak Terkait</option>
                  <option value="Diproses">Sedang Diproses</option>
                  <option value="Selesai">Selesai (Keputusan Akhir)</option>
                  <option value="Ditolak">Ditolak (Keputusan Akhir)</option>
                </Select>

                <Input
                  label="Penanggung Jawab / Tim Lapangan"
                  list="party-suggestions"
                  value={responseParty}
                  onChange={(e) => setResponseParty(e.target.value)}
                  placeholder={`Contoh: ${profile.ketua_rt_name || "Pengurus RT"}`}
                />

                {FINAL_STATUSES.includes(responseStatus) && (
                  <div className="p-3 rounded-xl bg-[#fef3d6] text-xs text-[#8a5108] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Status akhir membutuhkan penjelasan minimal 10 karakter di catatan tindakan.
                    </span>
                  </div>
                )}

                <Textarea
                  label="Catatan Tindakan Petugas"
                  rows={4}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Tuliskan tindak lanjut lapangan atau keputusan akhir untuk warga..."
                />

                {/* Foto Hasil Perbaikan */}
                <div className="space-y-2 pt-2 border-t border-[#ece7dd]">
                  <div className="text-xs font-bold text-[#17211c]">
                    Foto Hasil Perbaikan (Opsional, Maks. 2)
                  </div>
                  {afterPhotoItems.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {afterPhotoItems.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          className="rounded-xl overflow-hidden border border-[#e6e0d4] bg-white"
                        >
                          <img
                            src={item.previewUrl}
                            alt={`Foto hasil ${idx + 1}`}
                            className="w-full h-20 object-cover"
                          />
                          <div className="px-2 py-1 text-[11px] flex items-center justify-between border-t border-[#ece7dd]">
                            <span className="truncate">{formatFileSize(item.compressedSize)}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAfterPhoto(idx)}
                              className="text-rose-700 font-semibold cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {afterPhotoItems.length < 2 && (
                    <label className="min-h-10 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#cfc8b8] bg-[#eef8f4] hover:border-[#0e7d66] text-xs font-semibold text-[#0e7d66] cursor-pointer">
                      <Camera className="w-4 h-4" />
                      {compressingAfter ? "Memproses foto..." : "Tambah Foto Hasil Perbaikan"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        disabled={compressingAfter}
                        onChange={handleAfterPhotoPick}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Lampiran PDF / Surat */}
                {showPublicDocUpload ? (
                  <div className="space-y-2 pt-2 border-t border-[#ece7dd]">
                    <div className="text-xs font-bold text-[#17211c]">
                      Lampiran Surat / Dokumen (Maks. 3 MB)
                    </div>
                    {!responseAttachment ? (
                      <label className="min-h-10 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#cfc8b8] bg-[#eef8f4] hover:border-[#0e7d66] text-xs font-semibold text-[#0e7d66] cursor-pointer">
                        <Upload className="w-4 h-4" />
                        Pilih File PDF / Foto Surat
                        <input
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          onChange={handleAttachmentChange}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#d9f1e9] text-xs">
                        <span className="font-semibold truncate">{responseAttachment.name}</span>
                        <button
                          type="button"
                          onClick={() => setResponseAttachment(null)}
                          className="text-rose-700 font-semibold cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPublicDocUpload(true)}
                    className="text-xs font-semibold text-[#0e7d66] hover:underline cursor-pointer"
                  >
                    + Tambah lampiran dokumen PDF (opsional)
                  </button>
                )}

                <Button type="submit" className="w-full" loading={submittingResponse}>
                  <Save className="w-4 h-4" />
                  Simpan Perubahan
                </Button>
              </form>
            </Card>
          </div>
        </div>
      ) : (
        /* MODE A: DAFTAR LAPORAN WARGA (Detail.png) */
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#17211c] tracking-tight">
                Daftar Laporan Warga –{" "}
                <span className="whitespace-nowrap">{profile.rt_label}</span>
              </h1>
              <p className="text-sm text-[#5b6a62]">
                Kelola, pantau proses penanganan, dan respon aspirasi warga secara transparan.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <span className="px-3.5 py-2 rounded-full bg-[#d9f1e9] border border-[#d7efe6] text-xs font-bold text-[#0e7d66] whitespace-nowrap">
                Total: {totalCount} Laporan
              </span>
              <Button
                size="sm"
                variant="outline"
                className="whitespace-nowrap"
                onClick={handleExportCsv}
                disabled={reports.length === 0}
              >
                <Download className="w-4 h-4" />
                Ekspor CSV
              </Button>
              <Button size="sm" className="whitespace-nowrap" onClick={() => setIntakeOpen(true)}>
                <Plus className="w-4 h-4" />
                Catat Laporan
              </Button>
            </div>
          </div>

          {/* Filter Card */}
          <Card className="p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="admin-report-search" className="sr-only">
                Cari laporan
              </label>
              <Search className="w-4 h-4 text-[#5b6a62] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-report-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode tiket, judul laporan, pelapor..."
                className="w-full h-11 pl-10 pr-4 text-sm bg-white border border-[#e6e0d4] rounded-xl text-[#17211c] placeholder:text-[#8a978e] focus:outline-none focus:border-[#0e7d66]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status"
              className="w-full md:w-40 h-11 px-3 text-sm bg-white border border-[#e6e0d4] rounded-xl text-[#17211c] focus:outline-none focus:border-[#0e7d66] shrink-0"
            >
              <option value="Semua">Semua Status</option>
              <option value="Perlu Tindakan">Perlu Tindakan</option>
              <option value="Riwayat">Selesai / Ditolak</option>
              {SINGLE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter?.(e.target.value)}
              aria-label="Filter kategori"
              className="w-full md:w-44 h-11 px-3 text-sm bg-white border border-[#e6e0d4] rounded-xl text-[#17211c] focus:outline-none focus:border-[#0e7d66] shrink-0"
            >
              <option value="">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              aria-label="Filter sifat laporan"
              className="w-full md:w-36 h-11 px-3 text-sm bg-white border border-[#e6e0d4] rounded-xl text-[#17211c] focus:outline-none focus:border-[#0e7d66] shrink-0"
            >
              <option value="Semua">Semua Sifat</option>
              <option value="public">Publik</option>
              <option value="private">Surat Privat</option>
            </select>
          </Card>

          {/* Table Card */}
          <Card className="overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : reports.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#5b6a62]">
                Tidak ada laporan yang cocok dengan filter ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#eef8f4] border-b border-[#e6e0d4] text-[11px] font-bold uppercase tracking-wider text-[#5b6a62]">
                      <th className="py-3.5 px-5">KODE TIKET</th>
                      <th className="py-3.5 px-5">JUDUL LAPORAN</th>
                      <th className="py-3.5 px-5">KATEGORI</th>
                      <th className="py-3.5 px-5">STATUS</th>
                      <th className="py-3.5 px-5">TANGGAL</th>
                      <th className="py-3.5 px-5 text-right">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece7dd]">
                    {reports.map((report) => {
                      const statusMeta = STATUS_CONFIG[report.status] || STATUS_CONFIG.Menunggu;
                      return (
                        <tr
                          key={report.id}
                          className="hover:bg-[#f7f5f0] transition-colors align-middle"
                        >
                          <td className="py-4 px-5 font-mono font-bold text-[#17211c] whitespace-nowrap">
                            #{report.tracking_code}
                          </td>
                          <td className="py-4 px-5 min-w-[260px] max-w-md">
                            <div className="font-bold text-[#17211c] line-clamp-2 leading-snug">
                              {report.title}
                            </div>
                            <div className="text-xs text-[#78867d] mt-0.5">
                              Pelapor: {report.is_anonymous ? "Warga Anonim" : report.reporter_name}
                              {report.visibility === "private" ? " · Surat Privat" : ""}
                            </div>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <Badge variant="neutral">{report.category_name || "Umum"}</Badge>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <Badge variant={statusMeta.variant}>
                              {report.status === "Selesai" ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                              )}
                              {report.status}
                            </Badge>
                          </td>
                          <td className="py-4 px-5 text-xs text-[#5b6a62] whitespace-nowrap">
                            {formatDate(report.created_at)}
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedDetailReport(report)}
                            >
                              Lihat
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Pagination */}
            {!loading && totalCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-[#ece7dd] bg-white text-xs sm:text-sm text-[#5b6a62]">
                <span>
                  Menampilkan {startIdx}-{endIdx} dari {totalCount} laporan
                </span>
                {pagination?.totalPages > 1 && setPage && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Halaman sebelumnya"
                      className="w-8 h-8 rounded-lg border border-[#e6e0d4] inline-flex items-center justify-center hover:bg-[#eef8f4] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, idx) => {
                      const pNum = idx + 1;
                      const active = pNum === page;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setPage(pNum)}
                          className={`w-8 h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center cursor-pointer ${
                            active
                              ? "bg-[#0e7d66] text-white"
                              : "border border-[#e6e0d4] text-[#17211c] hover:bg-[#eef8f4]"
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                      aria-label="Halaman berikutnya"
                      className="w-8 h-8 rounded-lg border border-[#e6e0d4] inline-flex items-center justify-center hover:bg-[#eef8f4] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </>
      )}

      {/* MODAL CATAT LAPORAN MASUK */}
      <Modal
        isOpen={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        title="Catat Laporan Masuk"
        subtitle="Dokumentasikan laporan dari WhatsApp, tatap muka, atau rapat terbuka ke sistem RT"
        size="lg"
      >
        <form onSubmit={handleCreateIntake} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Saluran Masuk"
              value={intakeForm.source_channel}
              onChange={(e) => setIntakeForm((p) => ({ ...p, source_channel: e.target.value }))}
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="Tatap Muka">Tatap Muka / Langsung</option>
              <option value="Rapat Terbuka">Rapat Terbuka RT</option>
              <option value="Web">Portal Web</option>
            </Select>

            <Select
              label="Sifat Laporan"
              value={intakeForm.report_type}
              onChange={(e) =>
                setIntakeForm((p) => ({
                  ...p,
                  report_type: e.target.value,
                  is_anonymous: e.target.value === "administrasi" ? false : p.is_anonymous
                }))
              }
            >
              <option value="lingkungan">Lingkungan (Publik)</option>
              <option value="administrasi">Surat Warga (Privat)</option>
            </Select>

            <Select
              label="Urgensi"
              value={intakeForm.urgency}
              onChange={(e) => setIntakeForm((p) => ({ ...p, urgency: e.target.value }))}
            >
              <option value="Rendah">Rendah</option>
              <option value="Sedang">Sedang</option>
              <option value="Tinggi">Tinggi</option>
              <option value="Darurat">Darurat</option>
            </Select>
          </div>

          {intakeForm.report_type === "administrasi" && (
            <Select
              label="Jenis Keperluan Surat"
              value={intakeForm.letter_type}
              onChange={(e) => setIntakeForm((p) => ({ ...p, letter_type: e.target.value }))}
              required
            >
              <option value="">-- Pilih Jenis Surat --</option>
              {LETTER_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          )}

          {intakeForm.report_type === "lingkungan" && (
            <label className="flex items-center gap-2.5 text-sm font-semibold text-[#17211c] cursor-pointer">
              <input
                type="checkbox"
                checked={intakeForm.is_anonymous}
                onChange={(e) => setIntakeForm((p) => ({ ...p, is_anonymous: e.target.checked }))}
                className="w-5 h-5 accent-[#0e7d66]"
              />
              Catat sebagai Warga Anonim (tanpa nama pelapor)
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Pelapor"
              value={intakeForm.is_anonymous ? "Warga Anonim" : intakeForm.reporter_name}
              onChange={(e) => setIntakeForm((p) => ({ ...p, reporter_name: e.target.value }))}
              disabled={intakeForm.is_anonymous}
              required={!intakeForm.is_anonymous}
            />
            <Input
              label="Kontak / No. WA Pelapor"
              value={intakeForm.reporter_contact}
              onChange={(e) => setIntakeForm((p) => ({ ...p, reporter_contact: e.target.value }))}
              placeholder="0812xxxxxxxx"
              required={intakeForm.report_type === "administrasi"}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Kategori"
              value={intakeForm.category_id}
              onChange={(e) => setIntakeForm((p) => ({ ...p, category_id: e.target.value }))}
              required
            >
              <option value="">-- Pilih Kategori --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Input
              label="Pihak Penangan (Opsional)"
              list="party-suggestions"
              value={intakeForm.assigned_party}
              onChange={(e) => setIntakeForm((p) => ({ ...p, assigned_party: e.target.value }))}
              placeholder={`Misal: ${profile.kelurahan} / PJU`}
            />
          </div>

          <Input
            label="Judul Laporan"
            value={intakeForm.title}
            onChange={(e) => setIntakeForm((p) => ({ ...p, title: e.target.value }))}
            required
          />

          <Input
            label="Lokasi"
            value={intakeForm.location}
            onChange={(e) => setIntakeForm((p) => ({ ...p, location: e.target.value }))}
            placeholder="Gang / No. Rumah / Patokan"
            required
          />

          <Textarea
            label="Uraian Permasalahan"
            rows={3}
            value={intakeForm.description}
            onChange={(e) => setIntakeForm((p) => ({ ...p, description: e.target.value }))}
            required
          />

          <Textarea
            label="Usulan Solusi / Masukan Rapat (Opsional)"
            rows={2}
            value={intakeForm.proposed_solution}
            onChange={(e) => setIntakeForm((p) => ({ ...p, proposed_solution: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setIntakeOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={intakeSubmitting}>
              Simpan &amp; Terbitkan Tiket
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL BAGIKAN UPDATE KE WHATSAPP */}
      <Modal
        isOpen={Boolean(waShareReport)}
        onClose={() => setWaShareReport(null)}
        title="Bagikan Update ke WhatsApp"
        subtitle={
          waShareReport?.visibility === "private"
            ? "Laporan PRIVAT — kirim hanya ke WA pelapor, bukan ke grup umum."
            : `Siap dikirim ke ${profile.whatsapp_group_name || "Grup WA Warga"}`
        }
        size="md"
      >
        {waShareReport && (
          <div className="space-y-4">
            {waShareReport.visibility === "private" && (
              <div className="p-3.5 rounded-xl border-l-4 border-l-rose-700 bg-rose-50/70 text-sm text-rose-950">
                <strong>Perhatian:</strong> Ini adalah surat privat. Kirim hanya ke nomor WA pelapor (
                <strong>{waShareReport.reporter_contact || "tidak tercantum"}</strong>).
              </div>
            )}

            <pre className="p-4 rounded-xl bg-[#eef8f4] border border-[#e6e0d4] text-sm text-[#17211c] whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto">
              {waPreviewText}
            </pre>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setWaShareReport(null)}>
                Tutup
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await copyTextToClipboard(waPreviewText);
                    showToast("Teks WhatsApp berhasil disalin.", "success");
                  } catch {
                    showToast("Gagal menyalin teks.", "error");
                  }
                }}
              >
                <Copy className="w-4 h-4" />
                Salin Teks
              </Button>
              <Button onClick={() => openWhatsAppShare(waPreviewText)}>
                <Share2 className="w-4 h-4" />
                Buka WhatsApp
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL EDIT LAPORAN */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Data Laporan"
        subtitle={editTarget?.tracking_code}
        size="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Judul Laporan"
            value={editForm.title}
            onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Kategori"
              value={editForm.category_id}
              onChange={(e) => setEditForm((p) => ({ ...p, category_id: e.target.value }))}
            >
              <option value="">Umum</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            <Select
              label="Urgensi"
              value={editForm.urgency}
              onChange={(e) => setEditForm((p) => ({ ...p, urgency: e.target.value }))}
            >
              <option value="Rendah">Rendah</option>
              <option value="Sedang">Sedang</option>
              <option value="Tinggi">Tinggi</option>
              <option value="Darurat">Darurat</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Saluran Masuk"
              value={editForm.source_channel}
              onChange={(e) => setEditForm((p) => ({ ...p, source_channel: e.target.value }))}
            >
              <option value="Web">Web</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Tatap Muka">Tatap Muka</option>
              <option value="Rapat Terbuka">Rapat Terbuka</option>
            </Select>
            <Input
              label="Pihak Penangan"
              list="party-suggestions"
              value={editForm.assigned_party}
              onChange={(e) => setEditForm((p) => ({ ...p, assigned_party: e.target.value }))}
            />
          </div>
          <Input
            label="Lokasi"
            value={editForm.location}
            onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
            required
          />
          <Textarea
            label="Uraian"
            rows={3}
            value={editForm.description}
            onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
            required
          />
          <Textarea
            label="Usulan Solusi"
            rows={2}
            value={editForm.proposed_solution}
            onChange={(e) => setEditForm((p) => ({ ...p, proposed_solution: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Batal
            </Button>
            <Button type="submit" loading={savingEdit}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL KONFIRMASI HAPUS LAPORAN */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus Laporan"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-base text-[#3a6358] leading-relaxed">
              Apakah Anda yakin ingin menghapus laporan{" "}
              <strong className="font-mono text-[#17211c]">{deleteTarget.tracking_code}</strong> (
              {deleteTarget.title})? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                Batal
              </Button>
              <Button variant="danger" loading={deleting} onClick={handleDeleteReport}>
                Ya, Hapus Laporan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <datalist id="party-suggestions">
        {getAssignedPartySuggestions(profile).map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>
    </div>
  );
}
