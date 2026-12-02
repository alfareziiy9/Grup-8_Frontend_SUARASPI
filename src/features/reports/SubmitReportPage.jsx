import { useState, useEffect } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  Send,
  Lock,
  Globe,
  FileBadge2,
  LogIn,
  UserPlus,
  BadgeCheck,
  Camera,
  X
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { categoryService } from "../../services/categoryService";
import { reportService } from "../../services/reportService";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { sanitizeInput } from "../../utils/sanitize";
import { validateReportForm } from "../../utils/validators";
import { LETTER_TYPE_OPTIONS, formatFileSize } from "../../utils/formatters";
import { compressImageFile } from "../../utils/imageCompressor";

export function SubmitReportPage({ navigate }) {
  const { user, isAdmin, isAuthenticated, loadingAuth } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [createdReport, setCreatedReport] = useState(null);
  const [copied, setCopied] = useState(false);
  const [photoItems, setPhotoItems] = useState([]);
  const [compressingPhotos, setCompressingPhotos] = useState(false);

  useEffect(() => {
    return () => {
      photoItems.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, [photoItems]);

  const handlePhotoPick = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length === 0) return;

    const remainingSlots = 2 - photoItems.length;
    if (remainingSlots <= 0) {
      showToast("Maksimal 2 foto lampiran per laporan.", "error");
      return;
    }

    const toProcess = selected.slice(0, remainingSlots);
    if (selected.length > remainingSlots) {
      showToast("Hanya 2 foto pertama yang diambil (maksimal 2 foto).", "info");
    }

    setCompressingPhotos(true);
    try {
      const processed = [];
      for (const rawFile of toProcess) {
        const result = await compressImageFile(rawFile);
        processed.push(result);
      }
      setPhotoItems((prev) => [...prev, ...processed].slice(0, 2));
    } catch (err) {
      showToast(err.message || "Gagal memproses foto.", "error");
    } finally {
      setCompressingPhotos(false);
    }
  };

  const handleRemovePhoto = (index) => {
    setPhotoItems((prev) => {
      const removed = prev[index];
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const [form, setForm] = useState({
    report_type: "lingkungan",
    letter_type: "",
    is_anonymous: false,
    reporter_name: user?.name || "",
    reporter_contact: user?.phone || "",
    category_id: "",
    urgency: "Sedang",
    title: "",
    location: "",
    description: "",
    proposed_solution: ""
  });

  useEffect(() => {
    if (user) {
      const autoLocation = user.family_address
        ? `${user.family_address}${user.family_house_number ? ` ${user.family_house_number}` : ""}`
        : "";
      setForm((prev) => ({
        ...prev,
        reporter_name: prev.reporter_name || user.family_member_name || user.name || "",
        reporter_contact: prev.reporter_contact || user.phone || "",
        location: prev.location || autoLocation
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    categoryService
      .getAll()
      .then((res) => setCategories(res.data || []))
      .catch(() => {
        showToast("Gagal memuat daftar kategori dari server.", "error");
      });
  }, [isAuthenticated, showToast]);

  const isAdministrasi = form.report_type === "administrasi";
  const isKkLinked = Boolean(isAdmin || user?.family_verified || user?.family_id);
  const isPrivateLetterBlocked = isAdministrasi && !isKkLinked;
  const isAnonymousActive = !isAdministrasi && form.is_anonymous;

  const filteredCategories = categories.filter((cat) =>
    isAdministrasi
      ? Boolean(cat.requires_identity || cat.default_visibility === "private")
      : !cat.requires_identity
  );
  const displayCategories = filteredCategories.length > 0 ? filteredCategories : categories;

  const handleTypeSwitch = (nextType) => {
    const adminCat = categories.find((c) => c.requires_identity || c.default_visibility === "private");
    setForm((prev) => ({
      ...prev,
      report_type: nextType,
      letter_type: nextType === "administrasi" ? prev.letter_type : "",
      is_anonymous: nextType === "administrasi" ? false : prev.is_anonymous,
      category_id: nextType === "administrasi" && adminCat ? String(adminCat.id) : ""
    }));
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "category_id") {
      const picked = categories.find((c) => String(c.id) === String(value));
      if (picked && (picked.requires_identity || picked.default_visibility === "private")) {
        setForm((prev) => ({
          ...prev,
          category_id: value,
          report_type: "administrasi",
          is_anonymous: false
        }));
      } else {
        setForm((prev) => ({ ...prev, category_id: value }));
      }
    } else if (name === "letter_type") {
      setForm((prev) => ({
        ...prev,
        letter_type: value,
        title:
          !prev.title.trim() && value && value !== "Lainnya"
            ? `Permohonan ${value}`
            : prev.title
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isPrivateLetterBlocked) {
      showToast(
        "Pengajuan surat pengantar privat mewajibkan akun tertaut Data Induk KK terlebih dahulu.",
        "error"
      );
      return;
    }
    const validationErrors = validateReportForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast("Mohon periksa kembali isian formulir Anda.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await reportService.create({
        report_type: form.report_type,
        letter_type: isAdministrasi ? form.letter_type : null,
        is_anonymous: isAnonymousActive,
        reporter_name: isAnonymousActive ? "Warga Anonim" : sanitizeInput(form.reporter_name),
        reporter_contact: sanitizeInput(form.reporter_contact),
        category_id: Number(form.category_id),
        urgency: form.urgency,
        title: sanitizeInput(form.title),
        location: sanitizeInput(form.location),
        description: sanitizeInput(form.description),
        proposed_solution: sanitizeInput(form.proposed_solution),
        photos: photoItems.map((p) => p.file)
      });

      setCreatedReport(res.data);
      showToast("Laporan berhasil dikirim dan dicatat.", "success");
      photoItems.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPhotoItems([]);
      setForm({
        report_type: "lingkungan",
        letter_type: "",
        is_anonymous: false,
        reporter_name: user?.family_member_name || user?.name || "",
        reporter_contact: user?.phone || "",
        category_id: "",
        urgency: "Sedang",
        title: "",
        location: user?.family_address
          ? `${user.family_address}${user.family_house_number ? ` ${user.family_house_number}` : ""}`
          : "",
        description: "",
        proposed_solution: ""
      });
    } catch (err) {
      showToast(err.message || "Gagal mengirim laporan.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTicket = async () => {
    if (!createdReport?.tracking_code) return;
    try {
      await navigator.clipboard.writeText(createdReport.tracking_code);
      setCopied(true);
      showToast("Kode tiket berhasil disalin.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Gagal menyalin kode tiket.", "error");
    }
  };

  if (loadingAuth) {
    return (
      <div className="app-container py-10 max-w-2xl space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="app-container py-12 flex justify-center">
        <Card className="max-w-lg w-full p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Masuk Terlebih Dahulu untuk Melapor
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Masuk menggunakan Nomor WhatsApp dan password untuk menyampaikan laporan lingkungan
              (tetap tersedia pilihan anonim) maupun pengajuan surat pengantar RT.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              size="lg"
              onClick={() => navigate("login", { redirect: "submit", mode: "warga_login" })}
              className="w-full"
            >
              <LogIn className="w-4 h-4" />
              Masuk (No. WA)
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("login", { redirect: "submit", mode: "warga_register" })}
              className="w-full"
            >
              <UserPlus className="w-4 h-4" />
              Daftar Akun Baru
            </Button>
          </div>

          <p className="text-sm text-slate-600 pt-2 border-t border-slate-200">
            Ingin melihat laporan lingkungan tanpa login?{" "}
            <button
              type="button"
              onClick={() => navigate("reports")}
              className="font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
            >
              Buka Laporan Publik →
            </button>
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="app-container py-8 sm:py-10 max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Buat Laporan atau Pengajuan Surat
          </h1>
          {user?.family_verified && (
            <Badge variant="success">
              <BadgeCheck className="w-3.5 h-3.5" />
              Terverifikasi KK
            </Badge>
          )}
        </div>
        <p className="text-base text-slate-600">
          Pilih jenis layanan terlebih dahulu. Nomor WhatsApp Anda selalu dirahasiakan dari tampilan publik.
        </p>
      </div>

      {/* Formulir 1 Kolom Fokus (Standar GOV.UK) */}
      <Card className="p-5 sm:p-8 space-y-7">
        {/* Bagian 1: Pilih Jenis Layanan */}
        <section className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            1. Pilih Jenis Layanan <span className="text-rose-600">*</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => handleTypeSwitch("lingkungan")}
              className={`p-4 rounded-lg border-2 text-left transition-colors cursor-pointer space-y-1.5 ${
                !isAdministrasi
                  ? "border-emerald-700 bg-emerald-50/50"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
                Laporan Lingkungan (Publik)
              </div>
              <p className="text-sm text-slate-600 leading-snug">
                Jalan, got/sampah, PJU, keamanan, dan fasilitas umum. Tampil terbuka dan boleh anonim.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleTypeSwitch("administrasi")}
              className={`p-4 rounded-lg border-2 text-left transition-colors cursor-pointer space-y-1.5 ${
                isAdministrasi
                  ? "border-emerald-700 bg-emerald-50/50"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <FileBadge2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Surat Pengantar (Privat)
                </div>
                {!isKkLinked && (
                  <Badge variant="warning">
                    <Lock className="w-3 h-3" />
                    Wajib Tertaut KK
                  </Badge>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-snug">
                Surat pengantar RT, domisili, SKTM, dan dokumen pribadi. Hanya dilihat Anda dan Ketua RT.
              </p>
            </button>
          </div>
        </section>

        {isPrivateLetterBlocked ? (
          <div className="p-5 rounded-lg border-l-4 border-l-amber-600 bg-amber-50/60 border border-amber-200 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Pengajuan Surat Privat Khusus Warga Tertaut Data KK
              </h3>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                Akun Anda belum tertaut dengan Data Induk Kartu Keluarga (KK) {profile.rt_label}.
                Silakan ajukan penautan KK di Portal Warga terlebih dahulu agar permohonan surat
                dapat diproses Pengurus RT.
              </p>
              <p className="text-sm text-slate-700">
                Untuk keluhan fasilitas atau lingkungan umum, Anda tetap bisa langsung mengirim
                <strong> Laporan Lingkungan (Publik)</strong> sekarang.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => navigate("portal", { tab: "family" })}>
                Tautkan Data KK Sekarang →
              </Button>
              <Button variant="outline" onClick={() => handleTypeSwitch("lingkungan")}>
                Kembali ke Laporan Lingkungan
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-7" noValidate>
            {/* Bagian 2: Identitas & Detail Laporan */}
            <section className="pt-6 border-t border-slate-200 space-y-5">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                2. Identitas &amp; Detail {isAdministrasi ? "Permohonan Surat" : "Laporan"}
              </h2>

              {!isAdministrasi ? (
                <label className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_anonymous"
                    checked={form.is_anonymous}
                    onChange={handleChange}
                    className="mt-1 w-5 h-5 accent-emerald-700 rounded cursor-pointer shrink-0"
                  />
                  <div className="space-y-0.5">
                    <div className="text-sm sm:text-base font-bold text-slate-900">
                      Kirim sebagai Warga Anonim
                    </div>
                    <p className="text-sm text-slate-600">
                      Nama Anda disembunyikan di daftar publik, namun Anda tetap menerima kode tiket.
                    </p>
                  </div>
                </label>
              ) : (
                <div className="p-4 rounded-md border-l-4 border-l-emerald-700 bg-emerald-50/50 text-sm text-slate-800 space-y-1">
                  <div className="font-bold text-slate-900">Mode Privat Aktif</div>
                  <p>
                    Permohonan surat hanya dapat dilihat oleh Anda dan Pengurus RT.
                    {user?.family_verified && user?.family_kk_masked
                      ? ` Data diri terisi otomatis dari KK terverifikasi (${user.family_kk_masked}).`
                      : ""}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  label="Nama Pelapor"
                  name="reporter_name"
                  value={isAnonymousActive ? "Warga Anonim" : form.reporter_name}
                  onChange={handleChange}
                  placeholder="Contoh: Budi Santoso"
                  disabled={isAnonymousActive}
                  error={errors.reporter_name}
                  required={!isAnonymousActive}
                />
                <Input
                  label={isAdministrasi ? "Nomor WhatsApp Aktif" : "Nomor WhatsApp (Opsional)"}
                  name="reporter_contact"
                  type="tel"
                  inputMode="numeric"
                  value={form.reporter_contact}
                  onChange={handleChange}
                  placeholder="0812xxxxxxxx"
                  error={errors.reporter_contact}
                  hint="Hanya dilihat Pengurus RT untuk konfirmasi"
                  required={isAdministrasi}
                />
              </div>

              {isAdministrasi && (
                <Select
                  label="Jenis Keperluan Surat"
                  name="letter_type"
                  value={form.letter_type}
                  onChange={handleChange}
                  error={errors.letter_type}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Select
                  label="Kategori"
                  name="category_id"
                  value={form.category_id}
                  onChange={handleChange}
                  error={errors.category_id}
                  required
                >
                  <option value="">-- Pilih Kategori --</option>
                  {displayCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Tingkat Urgensi"
                  name="urgency"
                  value={form.urgency}
                  onChange={handleChange}
                  required
                >
                  <option value="Rendah">Rendah (Saran / Usulan)</option>
                  <option value="Sedang">Sedang (Penanganan Terjadwal)</option>
                  <option value="Tinggi">Tinggi (Mengganggu Warga)</option>
                  <option value="Darurat">Darurat (Tindakan Cepat)</option>
                </Select>
              </div>

              <Input
                label={isAdministrasi ? "Judul Permohonan Surat" : "Judul Laporan"}
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder={
                  isAdministrasi
                    ? "Contoh: Permohonan Surat Pengantar Pembaruan KK"
                    : "Contoh: Saluran Got Tersumbat di Gang II Depan Rumah No. 14"
                }
                error={errors.title}
                required
              />

              <Input
                label="Lokasi (Gang / Nomor Rumah / Patokan)"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder={`Contoh: Gang II ${profile.rt_label} Depan Rumah No. 14`}
                error={errors.location}
                required
              />

              <Textarea
                label={isAdministrasi ? "Keperluan & Kelengkapan Berkas" : "Uraian Permasalahan"}
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder={
                  isAdministrasi
                    ? "Tuliskan keperluan surat dan dokumen pendukung yang sudah disiapkan..."
                    : "Jelaskan kondisi di lapangan, sejak kapan terjadi, dan dampaknya bagi warga..."
                }
                error={errors.description}
                hint={`Minimal 10 karakter (${form.description.length} karakter terisi)`}
                required
              />

              <Textarea
                label="Usulan Solusi / Harapan Warga (Opsional)"
                name="proposed_solution"
                value={form.proposed_solution}
                onChange={handleChange}
                rows={3}
                placeholder="Contoh: Mohon dijadwalkan kerja bakti Minggu pagi atau dikoordinasikan ke Kelurahan..."
              />
            </section>

            {/* Bagian 3: Foto Bukti (Opsional) */}
            <section className="pt-6 border-t border-slate-200 space-y-3">
              <div className="space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  3. {isAdministrasi ? "Foto Berkas Pendukung" : "Foto Kondisi Awal"} (Opsional)
                </h2>
                <p className="text-sm text-slate-600">
                  {isAdministrasi
                    ? "Maksimal 2 foto berkas (JPG, PNG, WEBP). Disimpan privat untuk verifikasi Ketua RT."
                    : "Maksimal 2 foto kondisi lapangan (JPG, PNG, WEBP) untuk memudahkan pengecekan pengurus."}
                </p>
              </div>

              {photoItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {photoItems.map((item, idx) => (
                    <div
                      key={item.previewUrl}
                      className="rounded-lg overflow-hidden border border-slate-200 bg-white"
                    >
                      <img
                        src={item.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="w-full h-40 object-cover"
                      />
                      <div className="px-3 py-2 flex items-center justify-between gap-2 text-sm text-slate-700 border-t border-slate-200">
                        <span className="truncate font-medium">
                          {item.file.name} ({formatFileSize(item.compressedSize)})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0 inline-flex items-center gap-1"
                        >
                          <X className="w-4 h-4" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {photoItems.length < 2 && (
                <label className="min-h-12 flex items-center justify-center gap-2 px-4 py-3 rounded-md border border-dashed border-slate-400 bg-slate-50 hover:border-emerald-700 hover:bg-emerald-50/40 text-sm sm:text-base font-semibold text-slate-800 cursor-pointer transition-colors">
                  <Camera className="w-5 h-5 text-emerald-700" />
                  {compressingPhotos
                    ? "Memproses foto..."
                    : photoItems.length === 0
                      ? "Pilih 1–2 Foto dari Kamera / Galeri"
                      : "Tambah 1 Foto Lagi (1/2 terpasang)"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={compressingPhotos}
                    onChange={handlePhotoPick}
                    className="hidden"
                  />
                </label>
              )}
            </section>

            {/* Tombol Aksi Akhir */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-5 border-t border-slate-200">
              <Button variant="outline" onClick={() => navigate(isAdmin ? "admin" : "portal")}>
                Batal
              </Button>
              <Button type="submit" size="lg" loading={submitting}>
                <Send className="w-4 h-4" />
                {isAdministrasi ? "Kirim Permohonan Surat" : "Kirim Laporan"}
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Modal Tiket Berhasil */}
      <Modal
        isOpen={Boolean(createdReport)}
        onClose={() => setCreatedReport(null)}
        title="Laporan Berhasil Dicatat"
        size="md"
      >
        {createdReport && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-md border-l-4 border-l-emerald-700 bg-emerald-50/60">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-base sm:text-lg font-bold text-slate-900">
                  {createdReport.title}
                </h4>
                <p className="text-sm sm:text-base text-slate-700">
                  {createdReport.visibility === "private"
                    ? "Permohonan surat Anda disimpan secara privat dan menunggu verifikasi Pengurus RT."
                    : "Laporan lingkungan Anda sudah tercatat dan dapat dipantau progresnya."}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-center">
              <span className="block text-sm font-semibold text-slate-700">
                Kode Tiket Pelacakan (Simpan untuk Memantau Progres)
              </span>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="text-2xl font-mono font-extrabold text-emerald-800">
                  {createdReport.tracking_code}
                </span>
                <Button variant="outline" size="sm" onClick={handleCopyTicket}>
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" />
                      Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Salin Kode
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  const code = createdReport.tracking_code;
                  setCreatedReport(null);
                  navigate("track", { code });
                }}
              >
                Lacak Tiket Ini
              </Button>
              <Button
                onClick={() => {
                  const dest = createdReport.visibility === "private" && user ? "portal" : "reports";
                  setCreatedReport(null);
                  navigate(dest, dest === "portal" ? { tab: "reports" } : {});
                }}
              >
                {createdReport.visibility === "private" && user
                  ? "Lihat Laporan Saya"
                  : "Lihat Laporan Publik"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
