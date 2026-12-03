import { useState, useEffect, useCallback } from "react";
import { Calendar, Copy, MapPin, Plus, Share2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { activityService } from "../../services/activityService";
import { reportService } from "../../services/reportService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  formatDateTime,
  ACTIVITY_TYPE_CONFIG,
  ACTIVITY_STATUS_CONFIG
} from "../../utils/formatters";
import {
  buildActivityWhatsAppMessage,
  copyTextToClipboard,
  openWhatsAppShare
} from "../../utils/whatsapp";

const toLocalDateTimeInput = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function AdminActivitiesTab({ reports = [] }) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [activities, setActivities] = useState([]);
  const [publicReports, setPublicReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadActivities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await activityService.getAll({ limit: 50 });
      setActivities(res.data || []);
    } catch (err) {
      showToast(err.message || "Gagal memuat agenda rapat & kegiatan.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  useEffect(() => {
    let cancelled = false;
    reportService
      .getAll({ visibility: "public", limit: 50 })
      .then((res) => {
        if (!cancelled) setPublicReports(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setPublicReports([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openCreate = () => {
    setForm({
      title: "",
      activity_type: "rapat_rutin",
      event_date: toLocalDateTimeInput(new Date(Date.now() + 86400000 * 3).toISOString()),
      location: `Balai Pertemuan / Sekretariat ${profile.rt_label}`,
      description: "",
      status: "Terjadwal",
      minutes_summary: "",
      related_report_id: ""
    });
    setModalState({ mode: "create" });
  };

  const openEdit = (item) => {
    setForm({
      title: item.title || "",
      activity_type: item.activity_type || "kegiatan",
      event_date: toLocalDateTimeInput(item.event_date),
      location: item.location || "",
      description: item.description || "",
      status: item.status || "Terjadwal",
      minutes_summary: item.minutes_summary || "",
      related_report_id: item.related_report_id || ""
    });
    setModalState({ mode: "edit", item });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        event_date: form.event_date ? new Date(form.event_date).toISOString() : "",
        related_report_id: form.related_report_id ? Number(form.related_report_id) : null
      };
      if (modalState.mode === "create") {
        await activityService.create(payload);
        showToast("Agenda rapat / kegiatan berhasil ditambahkan.", "success");
      } else {
        await activityService.update(modalState.item.id, payload);
        showToast("Agenda rapat / kegiatan berhasil diperbarui.", "success");
      }
      setModalState(null);
      loadActivities();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan agenda.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await activityService.remove(deleteTarget.id);
      showToast(`Agenda "${deleteTarget.title}" berhasil dihapus.`, "success");
      setDeleteTarget(null);
      loadActivities();
    } catch (err) {
      showToast(err.message || "Gagal menghapus agenda.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm sm:text-base text-slate-600">
          Kelola jadwal rapat terbuka, kegiatan lingkungan, dan notulensi hasil pelaksanaan.
        </p>
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Buat Jadwal Baru
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : activities.length === 0 ? (
        <Card className="p-10 text-center text-base text-slate-600">
          Belum ada jadwal rapat atau kegiatan yang tercatat.
        </Card>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {activities.map((item) => {
            const typeMeta = ACTIVITY_TYPE_CONFIG[item.activity_type] || ACTIVITY_TYPE_CONFIG.kegiatan;
            const statusMeta = ACTIVITY_STATUS_CONFIG[item.status] || ACTIVITY_STATUS_CONFIG.Terjadwal;
            return (
              <article key={item.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={typeMeta.variant}>{typeMeta.short}</Badge>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await copyTextToClipboard(buildActivityWhatsAppMessage(item, profile));
                          showToast("Teks pengumuman WhatsApp disalin.", "success");
                        } catch {
                          showToast("Gagal menyalin teks WhatsApp.", "error");
                        }
                      }}
                    >
                      <Copy className="w-4 h-4" />
                      Salin WA
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openWhatsAppShare(buildActivityWhatsAppMessage(item, profile))}
                    >
                      <Share2 className="w-4 h-4" />
                      Bagikan WA
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-outline"
                      onClick={() => setDeleteTarget(item)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-emerald-700" />
                      {formatDateTime(item.event_date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-slate-500" />
                      {item.location}
                    </span>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {item.description}
                </p>

                {item.minutes_summary && (
                  <div className="border-l-4 border-emerald-700 bg-emerald-50/40 pl-4 py-2.5 text-sm sm:text-base text-slate-800">
                    <strong className="text-emerald-950">Notulensi:</strong> {item.minutes_summary}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Agenda */}
      <Modal
        isOpen={Boolean(modalState)}
        onClose={() => setModalState(null)}
        title={
          modalState?.mode === "edit"
            ? "Edit Agenda & Notulensi RT"
            : "Buat Jadwal Rapat / Kegiatan Baru"
        }
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Judul Agenda / Kegiatan"
            value={form.title || ""}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder={`Contoh: Rapat Terbuka Rutin Warga ${profile.rt_label}`}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Jenis Agenda"
              value={form.activity_type || "rapat_rutin"}
              onChange={(e) => setForm((p) => ({ ...p, activity_type: e.target.value }))}
            >
              <option value="rapat_rutin">Rapat Terbuka Rutin</option>
              <option value="rapat_darurat">Rapat Darurat / Mendesak</option>
              <option value="kegiatan">Kegiatan Lingkungan / Kerja Bakti</option>
              <option value="pengumuman">Pengumuman RT</option>
            </Select>
            <Select
              label="Status Pelaksanaan"
              value={form.status || "Terjadwal"}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="Terjadwal">Terjadwal</option>
              <option value="Berlangsung">Berlangsung</option>
              <option value="Selesai">Selesai</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Tanggal & Waktu"
              type="datetime-local"
              value={form.event_date || ""}
              onChange={(e) => setForm((p) => ({ ...p, event_date: e.target.value }))}
              required
            />
            <Input
              label="Lokasi Pelaksanaan"
              value={form.location || ""}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              required
            />
          </div>
          <Select
            label="Tautkan dengan Laporan Publik (Opsional)"
            value={form.related_report_id || ""}
            onChange={(e) => setForm((p) => ({ ...p, related_report_id: e.target.value }))}
          >
            <option value="">-- Tidak ditautkan --</option>
            {(publicReports.length > 0 ? publicReports : reports)
              .filter((r) => r.visibility === "public")
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.tracking_code} — {r.title}
                </option>
              ))}
            {form.related_report_id &&
              !(publicReports.length > 0 ? publicReports : reports).some(
                (r) => String(r.id) === String(form.related_report_id)
              ) && (
                <option value={form.related_report_id}>
                  Laporan #{form.related_report_id}
                </option>
              )}
          </Select>
          <Textarea
            label="Deskripsi / Pokok Bahasan"
            rows={3}
            value={form.description || ""}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            required
          />
          <Textarea
            label="Notulensi / Ringkasan Hasil Pelaksanaan (Opsional)"
            rows={3}
            value={form.minutes_summary || ""}
            onChange={(e) => setForm((p) => ({ ...p, minutes_summary: e.target.value }))}
            placeholder="Diisi setelah kegiatan selesai agar warga yang berhalangan hadir tetap tahu hasilnya..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalState(null)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan Agenda
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Agenda */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus Agenda"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-base text-slate-700 leading-relaxed">
              Apakah Anda yakin ingin menghapus agenda{" "}
              <strong className="text-slate-900">{deleteTarget.title}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                Batal
              </Button>
              <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
                Ya, Hapus Agenda
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
