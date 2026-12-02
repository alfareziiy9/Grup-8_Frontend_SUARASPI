import { useState } from "react";
import {
  Copy,
  Download,
  Lock,
  MessageSquarePlus,
  Plus,
  Search,
  Share2,
  AlertTriangle,
  BadgeCheck,
  Paperclip,
  Upload,
  X,
  Camera
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { reportService } from "../../services/reportService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDate,
  formatFileSize,
  LETTER_TYPE_OPTIONS,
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
  categories,
  stats,
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  visibilityFilter,
  setVisibilityFilter,
  channelFilter,
  setChannelFilter,
  onRefresh
}) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();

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

  const [respondTarget, setRespondTarget] = useState(null);
  const [responseText, setResponseText] = useState("");
  const [responseStatus, setResponseStatus] = useState("Diverifikasi");
  const [responseParty, setResponseParty] = useState("");
  const [responseAttachment, setResponseAttachment] = useState(null);
  const [showPublicDocUpload, setShowPublicDocUpload] = useState(false);
  const [afterPhotoItems, setAfterPhotoItems] = useState([]);
  const [compressingAfter, setCompressingAfter] = useState(false);
  const [submittingResponse, setSubmittingResponse] = useState(false);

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

  const clearAfterPhotos = () => {
    setAfterPhotoItems((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
  };

  const openRespondModal = (report, presetStatus = null) => {
    clearAfterPhotos();
    setRespondTarget(report);
    setResponseText("");
    setResponseAttachment(null);
    setShowPublicDocUpload(report.visibility === "private" || report.report_type === "administrasi");
    setResponseParty(report.assigned_party || "");
    setResponseStatus(
      presetStatus || (report.status === "Menunggu" ? "Diverifikasi" : report.status)
    );
  };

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
    try {
      const processed = [];
      for (const rawFile of selected.slice(0, remaining)) {
        const res = await compressImageFile(rawFile);
        processed.push(res);
      }
      setAfterPhotoItems((prev) => [...prev, ...processed].slice(0, 2));
    } catch (err) {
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

  const handleQuickStatusChange = async (report, nextStatus) => {
    if (FINAL_STATUSES.includes(nextStatus)) {
      openRespondModal(report, nextStatus);
      showToast(
        `Status "${nextStatus}" wajib disertai penjelasan keputusan akhir bagi warga.`,
        "info"
      );
      return;
    }

    try {
      await reportService.update(report.id, { status: nextStatus });
      showToast(`Status laporan ${report.tracking_code} diubah menjadi ${nextStatus}.`, "success");
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal mengubah status.", "error");
    }
  };

  const handleSendResponse = async (e) => {
    e.preventDefault();
    const isFinal = FINAL_STATUSES.includes(responseStatus);
    const minLen = isFinal ? 10 : 5;
    if (!responseText || responseText.trim().length < minLen) {
      showToast(
        isFinal
          ? "Penjelasan keputusan akhir minimal 10 karakter."
          : "Tanggapan minimal 5 karakter.",
        "error"
      );
      return;
    }

    setSubmittingResponse(true);
    try {
      const res = await reportService.addResponse(respondTarget.id, {
        response: responseText.trim(),
        status: responseStatus,
        assigned_party: responseParty.trim(),
        is_final_decision: isFinal,
        attachment: responseAttachment || undefined,
        after_photos: afterPhotoItems.map((p) => p.file)
      });
      showToast("Tanggapan resmi dan pembaruan status berhasil disimpan.", "success");
      setRespondTarget(null);
      setResponseAttachment(null);
      clearAfterPhotos();
      onRefresh();
      if (res.data) {
        setWaShareReport(res.data);
      }
    } catch (err) {
      showToast(err.message || "Gagal mengirim tanggapan.", "error");
    } finally {
      setSubmittingResponse(false);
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
      await reportService.update(editTarget.id, {
        ...editForm,
        category_id: editForm.category_id ? Number(editForm.category_id) : null
      });
      showToast("Data laporan berhasil diperbarui.", "success");
      setEditTarget(null);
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
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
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
    a.click();
    URL.revokeObjectURL(url);
    showToast("Rekap CSV berhasil diunduh.", "success");
  };

  const summary = stats?.summary || {
    total: 0,
    menunggu: 0,
    dalam_proses: 0,
    selesai: 0,
    privat: 0,
    perlu_tindakan: 0,
    riwayat: 0
  };
  const waPreviewText = waShareReport ? buildReportWhatsAppMessage(waShareReport, profile) : "";

  return (
    <div className="space-y-5">
      {/* Strip Metrik Laporan Datar (Hanya di Tab Laporan — Tanpa Ikon Pastel & Tanpa Ungu) */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Total Laporan</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{summary.total}</div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Menunggu</div>
          <div className="text-2xl font-extrabold text-amber-800 mt-0.5">{summary.menunggu}</div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Sedang Diproses</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {summary.dalam_proses ?? summary.diproses ?? 0}
          </div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Selesai</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">{summary.selesai}</div>
        </div>
        <div className="p-4 col-span-2 sm:col-span-1">
          <div className="text-sm font-medium text-slate-600">Surat Privat</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{summary.privat || 0}</div>
        </div>
      </div>

      {/* Baris Aksi & Bucket Status Utama */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "Perlu Tindakan", label: `Perlu Tindakan (${summary.perlu_tindakan ?? 0})` },
            { id: "Riwayat", label: `Riwayat Selesai / Ditolak (${summary.riwayat ?? 0})` },
            { id: "Semua", label: `Semua (${summary.total ?? reports.length})` }
          ].map((bucket) => (
            <button
              key={bucket.id}
              type="button"
              onClick={() => setStatusFilter(bucket.id)}
              className={`min-h-10 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                statusFilter === bucket.id
                  ? "bg-emerald-700 text-white"
                  : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {bucket.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportCsv} disabled={reports.length === 0}>
            <Download className="w-4 h-4" />
            Unduh CSV
          </Button>
          <Button size="sm" onClick={() => setIntakeOpen(true)}>
            <Plus className="w-4 h-4" />
            Catat Laporan Masuk
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {/* Toolbar Filter 1 Baris Rapi */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <label htmlFor="admin-report-search" className="sr-only">
              Cari laporan
            </label>
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="admin-report-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode tiket, judul, pelapor, atau lokasi..."
              className="w-full min-h-11 pl-10 pr-4 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={SINGLE_STATUSES.includes(statusFilter) ? statusFilter : ""}
              onChange={(e) => setStatusFilter(e.target.value || "Perlu Tindakan")}
              aria-label="Filter status spesifik"
              className="w-full min-h-11 px-3 py-2 text-sm sm:text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="">Semua Status</option>
              {SINGLE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              aria-label="Filter sifat laporan"
              className="w-full min-h-11 px-3 py-2 text-sm sm:text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="Semua">Semua Sifat</option>
              <option value="public">Publik (Lingkungan)</option>
              <option value="private">Privat (Surat Warga)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label="Filter saluran masuk"
              className="w-full min-h-11 px-3 py-2 text-sm sm:text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="Semua">Saluran</option>
              <option value="Web">Portal Web</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Tatap Muka">Tatap Muka</option>
              <option value="Rapat Terbuka">Rapat Terbuka</option>
            </select>
          </div>
        </div>

        {/* Tabel Laporan */}
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center text-base text-slate-600">
            Tidak ada laporan yang cocok dengan filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">Tiket</th>
                  <th className="py-3.5 px-4">Laporan &amp; Pelapor</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-emerald-50/20 align-top">
                    <td className="py-4 px-4 whitespace-nowrap space-y-1">
                      <div className="font-mono font-bold text-emerald-800">
                        {report.tracking_code}
                      </div>
                      <div className="text-sm text-slate-600">{formatDate(report.created_at)}</div>
                      <div className="text-xs font-medium text-slate-600">
                        Via {report.source_channel || "Web"}
                      </div>
                      {report.visibility === "private" && (
                        <div className="pt-0.5">
                          <Badge variant="warning">
                            <Lock className="w-3 h-3" />
                            Surat Privat
                          </Badge>
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 max-w-lg space-y-1.5">
                      <div className="font-bold text-base text-slate-900 leading-snug">
                        {report.title}
                      </div>

                      <div className="text-sm text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>
                          Pelapor:{" "}
                          <strong className="text-slate-900">
                            {report.is_anonymous ? "Warga Anonim" : report.reporter_name}
                          </strong>
                        </span>
                        {!report.is_anonymous && report.reporter_kk_verified && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            KK Terverifikasi
                          </span>
                        )}
                        {report.reporter_contact && (
                          <span className="text-slate-600">({report.reporter_contact})</span>
                        )}
                      </div>

                      <div className="text-sm text-slate-600">
                        {report.category_name} · Urgensi {report.urgency} · {report.location}
                      </div>

                      <p className="text-sm text-slate-700 line-clamp-2 leading-relaxed">
                        {report.description}
                      </p>

                      {(report.assigned_party ||
                        report.attachment_count > 0 ||
                        report.before_photo_count > 0 ||
                        report.after_photo_count > 0) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700 pt-0.5">
                          {report.assigned_party && (
                            <span className="text-emerald-800">
                              Penangan: {report.assigned_party}
                            </span>
                          )}
                          {report.attachment_count > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="w-3.5 h-3.5 text-emerald-700" />
                              {report.attachment_count} Lampiran
                            </span>
                          )}
                          {(report.before_photo_count > 0 || report.after_photo_count > 0) && (
                            <span className="inline-flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5 text-slate-600" />
                              Foto: {report.before_photo_count || 0} Awal /{" "}
                              {report.after_photo_count || 0} Hasil
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <select
                        value={report.status}
                        onChange={(e) => handleQuickStatusChange(report, e.target.value)}
                        aria-label={`Ubah status laporan ${report.tracking_code}`}
                        className="min-h-10 px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-emerald-700"
                      >
                        <option value="Menunggu">Menunggu</option>
                        <option value="Diverifikasi">Diverifikasi</option>
                        <option value="Diteruskan">Diteruskan</option>
                        <option value="Diproses">Diproses</option>
                        <option value="Selesai">Selesai (Isi Keputusan)</option>
                        <option value="Ditolak">Ditolak (Isi Alasan)</option>
                      </select>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap text-right">
                      <div className="flex flex-col items-end gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => openRespondModal(report)}
                        >
                          <MessageSquarePlus className="w-4 h-4" />
                          Tanggapi ({report.response_count || 0})
                        </Button>
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setWaShareReport(report)}
                          >
                            WA
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditModal(report)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger-outline"
                            onClick={() => setDeleteTarget(report)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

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
            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={intakeForm.is_anonymous}
                onChange={(e) => setIntakeForm((p) => ({ ...p, is_anonymous: e.target.checked }))}
                className="w-5 h-5 accent-emerald-700"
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
              placeholder="Nama warga yang melapor"
              required={!intakeForm.is_anonymous}
            />
            <Input
              label="Kontak WA Pelapor"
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

      {/* MODAL TANGGAPAN, FOTO HASIL & KEPUTUSAN AKHIR */}
      <Modal
        isOpen={Boolean(respondTarget)}
        onClose={() => {
          clearAfterPhotos();
          setRespondTarget(null);
        }}
        title="Beri Tanggapan & Perbarui Status"
        subtitle={
          respondTarget ? `${respondTarget.tracking_code} — ${respondTarget.title}` : undefined
        }
        size="md"
      >
        <form onSubmit={handleSendResponse} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Status Laporan"
              value={responseStatus}
              onChange={(e) => setResponseStatus(e.target.value)}
            >
              <option value="Menunggu">Menunggu</option>
              <option value="Diverifikasi">Diverifikasi RT</option>
              <option value="Diteruskan">Diteruskan ke Pihak Terkait</option>
              <option value="Diproses">Sedang Ditindaklanjuti</option>
              <option value="Selesai">Selesai (Keputusan Akhir)</option>
              <option value="Ditolak">Ditolak (Keputusan Akhir)</option>
            </Select>

            <Input
              label="Pihak Penangan"
              list="party-suggestions"
              value={responseParty}
              onChange={(e) => setResponseParty(e.target.value)}
              placeholder="Contoh: Kelurahan / Swadaya RT"
            />
          </div>

          {FINAL_STATUSES.includes(responseStatus) && (
            <div className="p-3.5 rounded-md border-l-4 border-l-amber-600 bg-amber-50/70 text-sm text-amber-950 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Tanggapan ini akan tampil sebagai <strong>Keputusan Akhir Pengurus RT</strong> pada
                halaman lacak tiket dan notifikasi warga.
              </span>
            </div>
          )}

          <Textarea
            label={
              FINAL_STATUSES.includes(responseStatus)
                ? "Penjelasan Keputusan Akhir Pengurus RT (Min. 10 Karakter)"
                : "Isi Tanggapan / Catatan Tindak Lanjut"
            }
            rows={4}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder={
              FINAL_STATUSES.includes(responseStatus)
                ? "Jelaskan hasil penyelesaian akhir atau alasan keputusan RT..."
                : "Tuliskan perkembangan tindak lanjut untuk warga..."
            }
            required
          />

          {/* Unggah Foto Hasil Perbaikan (Opsional) */}
          <div className="space-y-2.5 pt-3 border-t border-slate-200">
            <div className="text-sm font-bold text-slate-900">
              Foto Hasil Perbaikan (Opsional, Maks. 2 Foto)
            </div>

            {responseStatus === "Selesai" &&
              respondTarget?.report_type !== "administrasi" &&
              afterPhotoItems.length === 0 &&
              !(respondTarget?.after_photo_count > 0) && (
                <p className="text-sm text-amber-900 bg-amber-50 border-l-4 border-l-amber-600 px-3 py-2 rounded-r">
                  Dianjurkan melampirkan 1–2 foto hasil perbaikan agar warga melihat perbandingan
                  sebelum dan sesudah.
                </p>
              )}

            {afterPhotoItems.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {afterPhotoItems.map((item, idx) => (
                  <div
                    key={item.previewUrl}
                    className="rounded-md overflow-hidden border border-slate-200 bg-white"
                  >
                    <img
                      src={item.previewUrl}
                      alt={`Foto hasil ${idx + 1}`}
                      className="w-full h-28 object-cover"
                    />
                    <div className="px-2.5 py-1.5 text-xs text-slate-700 flex items-center justify-between gap-2 border-t border-slate-200">
                      <span className="truncate">{formatFileSize(item.compressedSize)}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAfterPhoto(idx)}
                        className="text-rose-700 font-semibold hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {afterPhotoItems.length < 2 && (
              <label className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-dashed border-slate-400 bg-slate-50 hover:border-emerald-700 text-sm font-semibold text-slate-800 cursor-pointer">
                <Camera className="w-4 h-4 text-emerald-700" />
                {compressingAfter
                  ? "Memproses foto..."
                  : afterPhotoItems.length === 0
                    ? "Pilih 1–2 Foto Hasil Perbaikan"
                    : "Tambah 1 Foto Lagi (1/2)"}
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

          {/* Unggah File Surat / Dokumen PDF */}
          {showPublicDocUpload ? (
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <div className="text-sm font-bold text-slate-900">
                Lampiran File Surat / Dokumen (PDF atau Foto, Maks. 3 MB)
              </div>
              <p className="text-sm text-slate-600">
                {respondTarget?.visibility === "private"
                  ? "Dokumen surat disimpan secara privat dan hanya dapat diunduh oleh pelapor serta Pengurus RT."
                  : "Opsional: lampirkan surat atau bukti resmi tindak lanjut."}
              </p>

              {!responseAttachment ? (
                <label className="min-h-11 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-dashed border-slate-400 bg-slate-50 hover:border-emerald-700 text-sm font-semibold text-slate-800 cursor-pointer">
                  <Upload className="w-4 h-4 text-emerald-700" />
                  Pilih File PDF atau Foto Surat
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={handleAttachmentChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="font-semibold text-slate-900 truncate">
                      {responseAttachment.name}
                    </span>
                    <span className="text-slate-600 shrink-0">
                      ({formatFileSize(responseAttachment.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResponseAttachment(null)}
                    className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0 inline-flex items-center gap-1"
                  >
                    <X className="w-4 h-4" />
                    Hapus
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowPublicDocUpload(true)}
                className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
              >
                + Tambah lampiran dokumen PDF (opsional)
              </button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button variant="outline" onClick={() => setRespondTarget(null)}>
              Batal
            </Button>
            <Button type="submit" loading={submittingResponse}>
              Simpan &amp; Siapkan Teks WA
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
              <div className="p-3.5 rounded-md border-l-4 border-l-rose-700 bg-rose-50/70 text-sm text-rose-950">
                <strong>Perhatian:</strong> Ini adalah surat privat. Kirim hanya ke nomor WA pelapor (
                <strong>{waShareReport.reporter_contact || "tidak tercantum"}</strong>).
              </div>
            )}

            <pre className="p-4 rounded-md bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto">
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
            <p className="text-base text-slate-700 leading-relaxed">
              Apakah Anda yakin ingin menghapus laporan{" "}
              <strong className="font-mono text-slate-900">{deleteTarget.tracking_code}</strong> (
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
