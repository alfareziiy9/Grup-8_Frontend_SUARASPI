import { useEffect, useState } from "react";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Button } from "../../components/ui/Button";
import { ErrorSummary } from "../../components/ui/ErrorSummary";
import { activityService } from "../../services/activityService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { useDirty } from "../../hooks/useDirty";

const toInputValue = (date) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/**
 * Menjadwalkan usulan/topik rapat warga ke agenda RT.
 * Memakai endpoint agenda yang sudah ada (POST /activities) dengan related_report_id.
 */
export function ScheduleTopicModal({ report, onClose, onScheduled }) {
  const { profile } = useRtProfile();
  const { showToast } = useToast();
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const dirty = useDirty(form, Boolean(report));

  useEffect(() => {
    if (!report) return;
    const when = new Date(Date.now() + 7 * 86400000);
    when.setHours(19, 30, 0, 0);
    setForm({
      title: `Pembahasan: ${report.title}`.slice(0, 200),
      activity_type: "rapat_rutin",
      event_date: toInputValue(when),
      location: `Balai Pertemuan / Sekretariat ${profile.rt_label}`,
      description: report.description || ""
    });
    setErrors({});
  }, [report, profile.rt_label]);

  const set = (name) => (e) => {
    setForm((p) => ({ ...p, [name]: e.target.value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title || form.title.trim().length < 5) errs.title = "Judul minimal 5 karakter.";
    if (!form.event_date) errs.event_date = "Tanggal dan waktu wajib diisi.";
    else if (new Date(form.event_date).getTime() < Date.now()) errs.event_date = "Pilih waktu yang belum lewat.";
    if (!form.location || form.location.trim().length < 4) errs.location = "Lokasi wajib diisi.";
    if (!form.description || form.description.trim().length < 10) errs.description = "Uraian minimal 10 karakter.";
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      await activityService.create({
        ...form,
        event_date: new Date(form.event_date).toISOString(),
        status: "Terjadwal",
        related_report_id: report.id
      });
      showToast("Topik berhasil dijadwalkan ke agenda rapat.", "success");
      onScheduled?.();
      onClose();
    } catch (err) {
      showToast(err.message || "Gagal menjadwalkan topik.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(report)}
      onClose={onClose}
      dirty={dirty}
      title="Jadwalkan ke Agenda Rapat"
      subtitle={report ? `${report.tracking_code} — ${report.title}` : ""}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ErrorSummary
          errors={errors}
          labels={{ title: "Judul", event_date: "Tanggal & waktu", location: "Lokasi", description: "Uraian" }}
        />
        <Input label="Judul Agenda" value={form.title || ""} onChange={set("title")} error={errors.title} required />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Jenis Agenda" value={form.activity_type || "rapat_rutin"} onChange={set("activity_type")}>
            <option value="rapat_rutin">Rapat Terbuka Rutin</option>
            <option value="rapat_darurat">Rapat Darurat / Mendesak</option>
          </Select>
          <Input
            label="Tanggal & Waktu"
            type="datetime-local"
            value={form.event_date || ""}
            onChange={set("event_date")}
            error={errors.event_date}
            required
          />
        </div>
        <Input label="Lokasi" value={form.location || ""} onChange={set("location")} error={errors.location} required />
        <Textarea
          label="Pokok Bahasan"
          rows={4}
          value={form.description || ""}
          onChange={set("description")}
          error={errors.description}
          required
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            Jadwalkan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
