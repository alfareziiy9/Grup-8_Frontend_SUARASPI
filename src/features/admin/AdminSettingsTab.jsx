import { useState, useEffect } from "react";
import { Save, KeyRound } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";
import { Button } from "../../components/ui/Button";
import { settingService } from "../../services/settingService";
import { authService } from "../../services/authService";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";

export function AdminSettingsTab() {
  const { profile, refreshProfile } = useRtProfile();
  const { showToast } = useToast();
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);

  const [pinForm, setPinForm] = useState({
    current_password: "",
    new_pin: "",
    confirm_pin: ""
  });
  const [savingPin, setSavingPin] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingService.updateProfile(form);
      await refreshProfile();
      showToast("Profil wilayah RT berhasil diperbarui di seluruh portal.", "success");
    } catch (err) {
      showToast(err.message || "Gagal menyimpan profil wilayah RT.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinForm.new_pin)) {
      showToast("PIN baru harus berupa tepat 6 digit angka.", "error");
      return;
    }
    if (pinForm.new_pin !== pinForm.confirm_pin) {
      showToast("Konfirmasi PIN baru tidak cocok.", "error");
      return;
    }

    setSavingPin(true);
    try {
      await authService.changeAdminPin({
        current_password: pinForm.current_password,
        new_pin: pinForm.new_pin
      });
      showToast("PIN keamanan 6 digit Pengurus RT berhasil diperbarui.", "success");
      setPinForm({ current_password: "", new_pin: "", confirm_pin: "" });
    } catch (err) {
      showToast(err.message || "Gagal memperbarui PIN keamanan.", "error");
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Profil Wilayah RT */}
      <Card className="lg:col-span-7 p-5 sm:p-7 space-y-6">
        <div className="pb-4 border-b border-slate-200 space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Profil Wilayah RT</h2>
          <p className="text-sm text-slate-600">
            Identitas wilayah pada Header, Beranda, Footer, dan teks WhatsApp akan otomatis mengikuti
            isian berikut.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Portal"
              name="portal_name"
              value={form.portal_name || ""}
              onChange={handleChange}
              required
            />
            <Input
              label="Label Wilayah (RT / RW)"
              name="rt_label"
              value={form.rt_label || ""}
              onChange={handleChange}
              placeholder="RT 14 RW 13"
              required
            />
          </div>

          {/* 2 kolom agar nama Kelurahan & Kecamatan panjang tidak terpotong */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Kelurahan"
              name="kelurahan"
              value={form.kelurahan || ""}
              onChange={handleChange}
              placeholder="Kelurahan Sidotopo Wetan"
              required
            />
            <Input
              label="Kecamatan"
              name="kecamatan"
              value={form.kecamatan || ""}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Kota / Kabupaten"
              name="kota"
              value={form.kota || ""}
              onChange={handleChange}
              required
            />
            <Input
              label="Nama Ketua RT"
              name="ketua_rt_name"
              value={form.ketua_rt_name || ""}
              onChange={handleChange}
              required
            />
          </div>

          <Input
            label="Nama Grup WhatsApp Warga"
            name="whatsapp_group_name"
            value={form.whatsapp_group_name || ""}
            onChange={handleChange}
          />

          <Input
            label="Alamat Sekretariat RT"
            name="sekretariat_address"
            value={form.sekretariat_address || ""}
            onChange={handleChange}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nomor Telepon / WhatsApp Pengurus"
              name="contact_phone"
              value={form.contact_phone || ""}
              onChange={handleChange}
            />
            <Input
              label="Email Resmi RT"
              name="contact_email"
              type="email"
              value={form.contact_email || ""}
              onChange={handleChange}
            />
          </div>

          <Textarea
            label="Catatan Jadwal Rapat Terbuka Rutin"
            name="meeting_schedule_note"
            rows={3}
            value={form.meeting_schedule_note || ""}
            onChange={handleChange}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" size="lg" loading={saving}>
              <Save className="w-4 h-4" />
              Simpan Profil Wilayah RT
            </Button>
          </div>
        </form>
      </Card>

      {/* Ubah PIN Keamanan Pengurus RT */}
      <Card className="lg:col-span-5 p-5 sm:p-7 space-y-6">
        <div className="pb-4 border-b border-slate-200 space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">Ubah PIN Keamanan</h2>
          <p className="text-sm text-slate-600">
            PIN 6 digit diminta pada tahap ke-2 setiap kali Pengurus RT masuk ke Dashboard.
          </p>
        </div>

        <form onSubmit={handleUpdatePin} className="space-y-4">
          <Input
            label="Password Akun Saat Ini"
            type="password"
            showPasswordToggle
            value={pinForm.current_password}
            onChange={(e) => setPinForm((p) => ({ ...p, current_password: e.target.value }))}
            placeholder="Konfirmasi password Anda"
            required
          />
          <Input
            label="PIN Baru (6 Digit Angka)"
            type="password"
            showPasswordToggle
            inputMode="numeric"
            maxLength={6}
            value={pinForm.new_pin}
            onChange={(e) =>
              setPinForm((p) => ({
                ...p,
                new_pin: e.target.value.replace(/[^0-9]/g, "").slice(0, 6)
              }))
            }
            placeholder="••••••"
            className="font-mono tracking-[0.3em]"
            required
          />
          <Input
            label="Ulangi PIN Baru"
            type="password"
            showPasswordToggle
            inputMode="numeric"
            maxLength={6}
            value={pinForm.confirm_pin}
            onChange={(e) =>
              setPinForm((p) => ({
                ...p,
                confirm_pin: e.target.value.replace(/[^0-9]/g, "").slice(0, 6)
              }))
            }
            placeholder="••••••"
            className="font-mono tracking-[0.3em]"
            required
          />
          <Button type="submit" size="lg" className="w-full" loading={savingPin}>
            <KeyRound className="w-4 h-4" />
            Simpan PIN Baru
          </Button>
        </form>
      </Card>
    </div>
  );
}
