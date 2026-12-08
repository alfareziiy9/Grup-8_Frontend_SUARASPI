import { useState, useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  FileText,
  Info,
  Layers,
  Lock,
  LogIn,
  Send,
  UserPlus,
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
import {
  LETTER_TYPE_OPTIONS,
  formatFileSize,
  formatKelurahanShort
} from "../../utils/formatters";
import { compressImageFile } from "../../utils/imageCompressor";

export function SubmitReportPage({ navigate }) {
  const { user, isAdmin, isAuthenticated, loadingAuth } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [step, setStep] = useState(2); // 2 = Isi Detail, 3 = Tinjau & Kirim
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [createdReport, setCreatedReport] = useState(null);
  const [copied, setCopied] = useState(false);
  const [photoItems, setPhotoItems] = useState([]);
  const [compressingPhotos, setCompressingPhotos] = useState(false);
  const photoItemsRef = useRef([]);

  useEffect(() => {
    photoItemsRef.current = photoItems;
  }, [photoItems]);

  useEffect(() => {
    return () => {
      photoItemsRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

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
    const processed = [];
    try {
      for (const rawFile of toProcess) {
        const result = await compressImageFile(rawFile);
        processed.push(result);
      }
      setPhotoItems((prev) => [...prev, ...processed].slice(0, 2));
    } catch (err) {
      processed.forEach((p) => {
        if (p?.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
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

  const handleCategorySelect = (cat) => {
    const isCatAdmin = Boolean(cat.requires_identity || cat.default_visibility === "private");
    setForm((prev) => ({
      ...prev,
      category_id: String(cat.id),
      report_type: isCatAdmin ? "administrasi" : "lingkungan",
      is_anonymous: isCatAdmin ? false : prev.is_anonymous
    }));
    if (errors.category_id) {
      setErrors((prev) => ({ ...prev, category_id: undefined }));
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "letter_type") {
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

  const handleNextToReview = () => {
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
      showToast("Mohon lengkapi isian formulir yang bertanda wajib (*).", "error");
      return;
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      setStep(2);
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
      setStep(2);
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
      <div className="app-container py-10 max-w-3xl space-y-4">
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
            <h1 className="text-2xl font-extrabold text-[#17211c]">
              Masuk Terlebih Dahulu untuk Melapor
            </h1>
            <p className="text-base text-[#5b6a62] leading-relaxed">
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

          <p className="text-sm text-[#5b6a62] pt-2 border-t border-[#e6e0d4]">
            Ingin melihat laporan lingkungan tanpa login?{" "}
            <button
              type="button"
              onClick={() => navigate("reports")}
              className="font-semibold text-[#0e7d66] hover:underline underline-offset-4 cursor-pointer"
            >
              Buka Papan Aspirasi →
            </button>
          </p>
        </Card>
      </div>
    );
  }

  const kelShort = formatKelurahanShort(profile.kelurahan);
  const selectedCategoryName =
    categories.find((c) => String(c.id) === String(form.category_id))?.name || "-";

  return (
    <div className="app-container py-8 sm:py-10 max-w-3xl space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211c] tracking-tight">
            Sampaikan Laporan Warga
          </h1>
          {user?.family_verified && (
            <Badge variant="success">
              <BadgeCheck className="w-3.5 h-3.5" />
              Terverifikasi KK
            </Badge>
          )}
        </div>
        <p className="text-sm text-[#5b6a62]">
          {profile.rt_label} {kelShort}
        </p>
      </div>

      {/* Main Card */}
      <Card className="p-5 sm:p-8 space-y-7">
        {/* Stepper Header 3 Tahap */}
        <div className="bg-[#eef8f4] border border-[#e6e0d4] rounded-xl px-4 py-3 flex items-center justify-between gap-2 sm:gap-3">
          {[
            { num: 1, title: "1. Jenis", sub: form.category_id ? "Dipilih" : "Pilih kategori" },
            { num: 2, title: "2. Detail", sub: step === 2 ? "Aktif" : "Selesai" },
            { num: 3, title: "3. Tinjau", sub: step === 3 ? "Aktif" : "Kirim" }
          ].map((item, idx, arr) => {
            const isDone =
              (item.num === 1 && Boolean(form.category_id)) ||
              (item.num === 2 && step === 3);
            const isActive =
              (item.num === 1 && !form.category_id && step === 2) ||
              (item.num === 2 && Boolean(form.category_id) && step === 2) ||
              (item.num === 3 && step === 3);
            return (
              <div key={item.num} className="contents">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-extrabold inline-flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-[#0e7d66] text-white"
                        : isDone
                          ? "bg-[#dceee4] text-[#0e7d66]"
                          : "bg-white border border-[#e6e0d4] text-[#78867d]"
                    }`}
                  >
                    {isDone && !isActive ? <Check className="w-3.5 h-3.5" /> : item.num}
                  </span>
                  <div className="leading-tight min-w-0">
                    <div
                      className={`text-xs font-bold whitespace-nowrap ${
                        isActive || isDone ? "text-[#17211c]" : "text-[#78867d]"
                      }`}
                    >
                      {item.title}
                    </div>
                    <div
                      className={`text-[11px] whitespace-nowrap hidden sm:block ${
                        isActive ? "font-bold text-[#0e7d66]" : "text-[#78867d]"
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                </div>
                {idx < arr.length - 1 && (
                  <div className="hidden sm:block flex-1 h-px bg-[#ded8ca]" />
                )}
              </div>
            );
          })}
        </div>

        {step === 2 ? (
          <div className="space-y-6">
            {/* Kategori Laporan Pill Buttons */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-sm font-bold text-[#17211c]">
                  <Layers className="w-4 h-4 text-[#0e7d66]" />
                  Kategori Laporan <span className="text-rose-600">*</span>
                </label>
                <span className="text-xs text-[#78867d]">Pilih salah satu</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {displayCategories.map((cat) => {
                  const active = String(form.category_id) === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0e7d66] border-[#0e7d66] text-white"
                          : "bg-white border-[#e6e0d4] text-[#215247] hover:bg-[#eef8f4]"
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      {cat.name}
                    </button>
                  );
                })}
              </div>
              {errors.category_id && (
                <p role="alert" className="text-xs font-semibold text-rose-700">
                  {errors.category_id}
                </p>
              )}
            </div>

            {/* Tipe Pengajuan: 2 Card Radio */}
            <div className="space-y-2.5">
              <label className="inline-flex items-center gap-1.5 text-sm font-bold text-[#17211c]">
                <FileText className="w-4 h-4 text-[#0e7d66]" />
                Tipe Pengajuan <span className="text-rose-600">*</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => handleTypeSwitch("lingkungan")}
                  className={`p-4 rounded-xl border-2 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    !isAdministrasi
                      ? "border-[#0e7d66] bg-[#eef8f4]"
                      : "border-[#e6e0d4] bg-white hover:border-[#cfc8b8]"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#17211c]">
                      <span>Pengaduan / Keluhan</span>
                      {!isAdministrasi && <Badge variant="success">Aktif</Badge>}
                    </div>
                    <p className="text-xs text-[#5b6a62] leading-snug">
                      Laporan kendala fasilitas lingkungan atau ketertiban umum.
                    </p>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center ${
                      !isAdministrasi ? "border-[#0e7d66]" : "border-[#a9b5ac]"
                    }`}
                  >
                    {!isAdministrasi && <span className="w-2 h-2 rounded-full bg-[#0e7d66]" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTypeSwitch("administrasi")}
                  className={`p-4 rounded-xl border-2 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isAdministrasi
                      ? "border-[#0e7d66] bg-[#eef8f4]"
                      : "border-[#e6e0d4] bg-white hover:border-[#cfc8b8]"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-[#17211c]">
                      <span>Permohonan Layanan</span>
                      {isAdministrasi && <Badge variant="success">Aktif</Badge>}
                      {!isKkLinked && (
                        <Badge variant="warning">
                          <Lock className="w-3 h-3" />
                          Wajib KK
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#5b6a62] leading-snug">
                      Surat pengantar RT atau layanan privat (memerlukan identitas).
                    </p>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center ${
                      isAdministrasi ? "border-[#0e7d66]" : "border-[#a9b5ac]"
                    }`}
                  >
                    {isAdministrasi && <span className="w-2 h-2 rounded-full bg-[#0e7d66]" />}
                  </span>
                </button>
              </div>
            </div>

            {isPrivateLetterBlocked ? (
              <div className="p-5 rounded-xl border-l-4 border-l-amber-600 bg-amber-50/70 border border-amber-200 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-[#17211c]">
                    Pengajuan Surat Privat Khusus Warga Tertaut Data KK
                  </h3>
                  <p className="text-sm text-[#3a6358] leading-relaxed">
                    Akun Anda belum tertaut dengan Data Induk Kartu Keluarga (KK) {profile.rt_label}.
                    Silakan ajukan penautan KK di Portal Warga terlebih dahulu agar permohonan surat
                    dapat diproses Pengurus RT.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={() => navigate("portal", { tab: "family" })}>
                    Tautkan Data KK Sekarang →
                  </Button>
                  <Button variant="outline" onClick={() => handleTypeSwitch("lingkungan")}>
                    Kembali ke Pengaduan Lingkungan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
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

                <Input
                  label={isAdministrasi ? "Judul Permohonan Surat" : "Judul Laporan"}
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder={
                    isAdministrasi
                      ? "Contoh: Permohonan Surat Pengantar KK"
                      : "Contoh: Lampu jalan mati di Gang 2"
                  }
                  hint="Tuliskan ringkasan pokok masalah secara singkat dan jelas."
                  error={errors.title}
                  required
                />

                {/* Deskripsi Masalah + Counter & Hint */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="submit-description"
                      className="text-sm sm:text-base font-semibold text-[#17211c]"
                    >
                      {isAdministrasi ? "Keperluan & Kelengkapan Berkas" : "Deskripsi Masalah"}{" "}
                      <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-xs font-medium text-[#78867d]">
                      {form.description.length} / 500 karakter
                    </span>
                  </div>
                  <textarea
                    id="submit-description"
                    name="description"
                    rows={4}
                    maxLength={500}
                    value={form.description}
                    onChange={handleChange}
                    placeholder={
                      isAdministrasi
                        ? "Tuliskan keperluan surat dan dokumen pendukung yang sudah disiapkan..."
                        : "Jelaskan kondisi di lapangan, sejak kapan terjadi, dan dampaknya bagi warga..."
                    }
                    className={`w-full px-3.5 py-2.5 text-sm sm:text-base bg-white border rounded-xl text-[#17211c] placeholder:text-[#8a978e] focus:outline-none focus:ring-2 ${
                      errors.description
                        ? "border-rose-500 focus:border-rose-600 focus:ring-rose-200"
                        : "border-[#e6e0d4] focus:border-[#0e7d66] focus:ring-[#0e7d66]/15"
                    }`}
                  />
                  {errors.description && (
                    <p role="alert" className="text-xs font-semibold text-rose-700">
                      {errors.description}
                    </p>
                  )}
                  {form.description.trim().length > 0 && form.description.trim().length < 30 && (
                    <div className="px-3.5 py-2 rounded-xl bg-[#d9f1e9] border border-[#d7efe6] text-xs text-[#0e7d66] flex items-center gap-2">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>
                        <strong>Saran perbaikan:</strong> Mohon tambahkan sedikit detail patokan
                        lokasi atau dampaknya (min. 30 karakter).
                      </span>
                    </div>
                  )}
                </div>

                <Input
                  label="Lokasi Kejadian"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder={`Contoh: Tikungan dekat Pos Ronda ${profile.rt_label}`}
                  hint={`Tuliskan lokasi atau patokan fisik kejadian di lingkungan ${profile.rt_label}.`}
                  error={errors.location}
                  required
                />

                {/* Tingkat Urgensi Pills */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-[#17211c]">
                    Tingkat Urgensi <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: "Sedang", label: "Biasa", icon: Check },
                      { value: "Tinggi", label: "Mendesak", icon: AlertCircle },
                      { value: "Darurat", label: "Darurat", icon: AlertCircle }
                    ].map((opt) => {
                      const active = form.urgency === opt.value;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, urgency: opt.value }))}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#0e7d66] border-[#0e7d66] text-white"
                              : opt.value !== "Sedang"
                                ? "bg-white border-[#e6e0d4] text-rose-700 hover:bg-rose-50"
                                : "bg-white border-[#e6e0d4] text-[#215247] hover:bg-[#eef8f4]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Foto Bukti Lapangan */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-bold text-[#17211c]">
                      {isAdministrasi ? "Foto Berkas Pendukung" : "Foto Bukti Lapangan"}
                    </label>
                    <span className="text-xs text-[#78867d]">
                      {photoItems.length} dari 2 foto terunggah
                    </span>
                  </div>
                  <p className="text-xs text-[#5b6a62]">
                    {isAdministrasi
                      ? "Unggah foto berkas (maks. 2 foto, JPG/PNG/WEBP). Disimpan privat untuk verifikasi Ketua RT."
                      : "Unggah foto pendukung agar tim teknis RT dapat memperkirakan kebutuhan perbaikan (maks. 2 foto, JPG/PNG/WEBP)."}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {photoItems.map((item, idx) => (
                      <div
                        key={item.previewUrl}
                        className="rounded-xl overflow-hidden border border-[#e6e0d4] bg-white"
                      >
                        <img
                          src={item.previewUrl}
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-28 object-cover"
                        />
                        <div className="px-2.5 py-2 flex items-center justify-between gap-2 text-xs text-[#215247] border-t border-[#ece7dd]">
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{item.file.name}</div>
                            <div className="text-[11px] text-[#78867d]">
                              {formatFileSize(item.compressedSize)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            aria-label="Hapus foto"
                            className="text-rose-700 hover:bg-rose-50 p-1 rounded cursor-pointer shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {photoItems.length < 2 && (
                      <label className="min-h-[146px] rounded-xl border-2 border-dashed border-[#c7ddd1] bg-[#f7f5f0] hover:border-[#0e7d66] hover:bg-[#eff8f3] flex flex-col items-center justify-center gap-1.5 p-4 text-center cursor-pointer transition-colors">
                        <Camera className="w-5 h-5 text-[#0e7d66]" />
                        <span className="text-xs font-bold text-[#0e7d66]">
                          {compressingPhotos ? "Memproses..." : "+ Tambah Foto"}
                        </span>
                        <span className="text-[11px] text-[#78867d]">Format JPG/PNG/WEBP</span>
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
                  </div>
                </div>

                {/* Toggle Anonim */}
                <div className="p-4 rounded-xl bg-[#eef8f4] border border-[#e6e0d4] flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <EyeOff className="w-4 h-4 text-[#0e7d66] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-[#17211c]">
                        Kirim Sebagai Laporan Anonim
                      </div>
                      <p className="text-xs text-[#5b6a62]">
                        {isAdministrasi
                          ? "Permohonan layanan memerlukan identitas Anda."
                          : "Nama dan identitas Anda akan disamarkan dari publik pada laporan umum."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAnonymousActive}
                    disabled={isAdministrasi}
                    onClick={() =>
                      !isAdministrasi &&
                      setForm((prev) => ({ ...prev, is_anonymous: !prev.is_anonymous }))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      isAdministrasi
                        ? "bg-slate-200 cursor-not-allowed"
                        : isAnonymousActive
                          ? "bg-[#0e7d66] cursor-pointer"
                          : "bg-[#c8dad0] cursor-pointer"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        isAnonymousActive ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Nama & Kontak Pelapor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Pelapor"
                    name="reporter_name"
                    value={isAnonymousActive ? "Warga Anonim" : form.reporter_name}
                    onChange={handleChange}
                    disabled={isAnonymousActive}
                    error={errors.reporter_name}
                    hint={
                      isAdministrasi
                        ? "Permohonan layanan memerlukan identitas Anda."
                        : undefined
                    }
                    required={!isAnonymousActive}
                  />
                  <Input
                    label="Nomor Kontak / WhatsApp"
                    name="reporter_contact"
                    type="tel"
                    inputMode="numeric"
                    value={form.reporter_contact}
                    onChange={handleChange}
                    error={errors.reporter_contact}
                    hint="Untuk menerima notifikasi status progres laporan."
                    required={isAdministrasi}
                  />
                </div>

                {/* Tombol Footer Step 2 */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#ece7dd]">
                  <Button
                    variant="outline"
                    onClick={() => navigate(isAdmin ? "admin" : "reports")}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Kembali
                  </Button>
                  <Button onClick={handleNextToReview}>
                    Lanjut ke Tinjau
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* STEP 3: Tinjau & Kirim */
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="bg-[#eef8f4] border border-[#e6e0d4] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#17211c]">
                  Ringkasan Laporan Sebelum Dikirim
                </h2>
                <Badge variant={isAdministrasi ? "warning" : "success"}>
                  {isAdministrasi ? "Privat (Layanan Surat)" : "Publik (Lingkungan)"}
                </Badge>
              </div>

              <dl className="divide-y divide-[#e6e0d4] text-sm">
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Kategori</dt>
                  <dd className="sm:col-span-2 font-bold text-[#17211c]">
                    {selectedCategoryName}
                    {isAdministrasi && form.letter_type ? ` · ${form.letter_type}` : ""}
                  </dd>
                </div>
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Judul</dt>
                  <dd className="sm:col-span-2 font-bold text-[#17211c]">{form.title}</dd>
                </div>
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Lokasi</dt>
                  <dd className="sm:col-span-2 font-semibold text-[#17211c]">{form.location}</dd>
                </div>
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Urgensi &amp; Pelapor</dt>
                  <dd className="sm:col-span-2 text-[#17211c]">
                    {form.urgency} ·{" "}
                    <strong>
                      {isAnonymousActive ? "Warga Anonim" : form.reporter_name}
                    </strong>
                    {form.reporter_contact ? ` (${form.reporter_contact})` : ""}
                  </dd>
                </div>
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Uraian</dt>
                  <dd className="sm:col-span-2 text-[#215247] whitespace-pre-line">
                    {form.description}
                  </dd>
                </div>
                <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[#5b6a62] font-medium">Foto Lampiran</dt>
                  <dd className="sm:col-span-2 text-[#17211c]">
                    {photoItems.length > 0 ? `${photoItems.length} foto siap diunggah` : "Tidak ada"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4" />
                Ubah Detail
              </Button>
              <Button type="submit" size="lg" loading={submitting}>
                <Send className="w-4 h-4" />
                {isAdministrasi ? "Kirim Permohonan Surat" : "Kirim Laporan Sekarang"}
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
            <div className="flex items-start gap-3 p-4 rounded-xl border-l-4 border-l-[#0e7d66] bg-[#eef8f4]">
              <CheckCircle2 className="w-6 h-6 text-[#0e7d66] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-base sm:text-lg font-bold text-[#17211c]">
                  {createdReport.title}
                </h4>
                <p className="text-sm text-[#5b6a62]">
                  {createdReport.visibility === "private"
                    ? "Permohonan surat Anda disimpan secara privat dan menunggu verifikasi Pengurus RT."
                    : "Laporan lingkungan Anda sudah tercatat dan dapat dipantau progresnya."}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#eef8f4] border border-[#e6e0d4] space-y-2 text-center">
              <span className="block text-sm font-semibold text-[#5b6a62]">
                Kode Tiket Pelacakan (Simpan untuk Memantau Progres)
              </span>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="text-2xl font-mono font-extrabold text-[#0e7d66]">
                  {createdReport.tracking_code}
                </span>
                <Button variant="outline" size="sm" onClick={handleCopyTicket}>
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#0e7d66]" />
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
                  : "Lihat Papan Aspirasi"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
