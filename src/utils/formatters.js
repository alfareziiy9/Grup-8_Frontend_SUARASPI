export const formatDate = (dateInput) => {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

export const formatDateTime = (dateInput) => {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "-";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60000) return "Baru saja";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days <= 7) return `${days} hari lalu`;
  return formatDate(dateInput);
};

export const STATUS_CONFIG = {
  Menunggu: {
    variant: "warning",
    label: "Menunggu Verifikasi",
    dot: "bg-amber-500",
    stepIndex: 0
  },
  Diverifikasi: {
    variant: "info",
    label: "Diverifikasi RT",
    dot: "bg-cyan-500",
    stepIndex: 1
  },
  Diteruskan: {
    variant: "info",
    label: "Diteruskan ke Pihak Terkait",
    dot: "bg-indigo-500",
    stepIndex: 2
  },
  Diproses: {
    variant: "warning",
    label: "Sedang Ditindaklanjuti",
    dot: "bg-amber-500",
    stepIndex: 2
  },
  Selesai: {
    variant: "success",
    label: "Selesai Ditangani",
    dot: "bg-emerald-500",
    stepIndex: 3
  },
  Ditolak: {
    variant: "danger",
    label: "Ditolak",
    dot: "bg-rose-500",
    stepIndex: 3
  }
};

export const URGENCY_CONFIG = {
  Rendah: { variant: "neutral", label: "Rendah" },
  Sedang: { variant: "info", label: "Sedang" },
  Tinggi: { variant: "warning", label: "Tinggi" },
  Darurat: { variant: "danger", label: "Darurat" }
};

export const CHANNEL_CONFIG = {
  Web: { label: "Portal Web", variant: "neutral" },
  WhatsApp: { label: "WhatsApp", variant: "success" },
  "Tatap Muka": { label: "Tatap Muka", variant: "info" },
  "Rapat Terbuka": { label: "Rapat Terbuka", variant: "warning" }
};

export const ACTIVITY_TYPE_CONFIG = {
  rapat_rutin: { label: "Rapat Terbuka Rutin (2x/Bulan)", short: "Rapat Rutin", variant: "info" },
  rapat_darurat: { label: "Rapat Darurat / Mendesak", short: "Rapat Darurat", variant: "danger" },
  kegiatan: { label: "Kegiatan Lingkungan", short: "Kegiatan", variant: "success" },
  pengumuman: { label: "Pengumuman RT", short: "Pengumuman", variant: "warning" }
};

export const ACTIVITY_STATUS_CONFIG = {
  Terjadwal: { label: "Terjadwal", variant: "info" },
  Berlangsung: { label: "Berlangsung", variant: "warning" },
  Selesai: { label: "Selesai", variant: "success" },
  Dibatalkan: { label: "Dibatalkan", variant: "danger" }
};

export const REQUEST_TYPE_LABELS = {
  link_family: "Tautkan / Daftar Nomor KK",
  update_family: "Ubah Data Kartu Keluarga",
  add_member: "Tambah Anggota Keluarga",
  update_member: "Ubah Data Anggota Keluarga",
  remove_member: "Hapus Anggota Keluarga"
};

export const FAMILY_FIELD_LABELS = {
  kk_number: "Nomor KK",
  nik: "NIK",
  full_name: "Nama Lengkap",
  head_of_family: "Kepala Keluarga",
  relation_to_head: "Hubungan dalam KK",
  gender: "Jenis Kelamin",
  birth_date: "Tanggal Lahir",
  occupation: "Pekerjaan / Status",
  phone: "Nomor HP / WA",
  address: "Alamat / Gang",
  house_number: "Nomor Rumah",
  housing_status: "Status Hunian",
  notes: "Catatan"
};

export const REQUEST_STATUS_CONFIG = {
  pending: { label: "Menunggu Verifikasi RT", variant: "warning" },
  approved: { label: "Disetujui", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" }
};

export const ROLE_LABELS = {
  warga: "Warga",
  ketua_rt: "Ketua RT",
  sekretaris_rt: "Sekretaris RT",
  admin: "Pengurus RT",
  kepala_desa: "Pengurus Wilayah"
};

export const maskSensitiveNumber = (value, visiblePrefix = 6) => {
  if (!value) return "-";
  const str = String(value).trim();
  if (!str) return "-";
  if (str.includes("*")) return str;
  if (str.length <= visiblePrefix) return "*".repeat(str.length);
  return `${str.slice(0, visiblePrefix)}${"*".repeat(str.length - visiblePrefix)}`;
};

export const MATCH_STATUS_CONFIG = {
  matched_master: {
    label: "Data Cocok di Master RT",
    variant: "success"
  },
  kk_found_member_unmatched: {
    label: "KK Ditemukan · Perlu Cek Anggota",
    variant: "warning"
  },
  not_found: {
    label: "KK Baru (Belum di Master RT)",
    variant: "info"
  }
};

export const LETTER_TYPE_OPTIONS = [
  "Surat Pengantar KTP/KK",
  "Surat Keterangan Domisili",
  "Surat Keterangan Tidak Mampu (SKTM)",
  "Surat Pengantar Nikah",
  "Surat Keterangan Usaha (SKU)",
  "Surat Pengantar SKCK",
  "Surat Keterangan Kematian",
  "Lainnya"
];

export const formatFileSize = (bytes) => {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

export const formatKelurahanAbbr = (kelurahan = "") => {
  const clean = String(kelurahan || "").trim();
  if (!clean) return "";
  if (/^kel\.\s*/i.test(clean)) return clean.replace(/^kel\.\s*/i, "Kel. ");
  if (/^kelurahan\s+/i.test(clean)) return clean.replace(/^kelurahan\s+/i, "Kel. ");
  return `Kel. ${clean}`;
};

export const formatKelurahanShort = (kelurahan = "") => {
  return String(kelurahan || "")
    .trim()
    .replace(/^(kelurahan|kel\.?)\s+/i, "");
};

export const formatKecamatanAbbr = (kecamatan = "") => {
  const clean = String(kecamatan || "").trim();
  if (!clean) return "";
  if (/^kec\.\s*/i.test(clean)) return clean.replace(/^kec\.\s*/i, "Kec. ");
  if (/^kecamatan\s+/i.test(clean)) return clean.replace(/^kecamatan\s+/i, "Kec. ");
  return `Kec. ${clean}`;
};

export const formatKotaShort = (kota = "") => {
  return String(kota || "")
    .trim()
    .replace(/^kota\s+/i, "");
};

export const buildFooterCopyright = (profile = {}) => {
  const year = 2026;
  const rtLabel = profile.rt_label || "RT 14 RW 13";
  const kelShort = formatKelurahanShort(profile.kelurahan || "Kelurahan Sidotopo Wetan");
  const kecAbbr = formatKecamatanAbbr(profile.kecamatan || "Kecamatan Kenjeran");
  const kotaShort = formatKotaShort(profile.kota || "Kota Surabaya");
  const portalName = profile.portal_name || "SUARASPI";
  const areaParts = [
    `${rtLabel}${kelShort ? ` ${kelShort}` : ""}`.trim(),
    kecAbbr,
    kotaShort
  ].filter(Boolean);
  return `© ${year} Pengurus ${areaParts.join(", ")}. Platform ${portalName}.`;
};

export const getAssignedPartySuggestions = (profile = {}) => {
  const rtLabel = profile.rt_label || "RT";
  const kelurahan = profile.kelurahan || "Kelurahan setempat";
  return [
    `Pengurus ${rtLabel}`,
    `Swadaya / Kerja Bakti Warga ${rtLabel}`,
    kelurahan,
    "Pengurus RW Setempat",
    "Dinas PU / Binamarga",
    "Dinas Kebersihan / LH",
    "Petugas PJU / PLN",
    "Babinsa / Bhabinkamtibmas"
  ];
};

export const ASSIGNED_PARTY_SUGGESTIONS = getAssignedPartySuggestions();
