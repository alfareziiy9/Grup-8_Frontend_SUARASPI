// DIBANGKITKAN OTOMATIS oleh build_app.py — jangan diedit manual.
export const FILE_TO_ROUTE = {
  "suaraspilanding": "/",
  "detailagendaumum": "/agenda-umum",
  "masuksuaraspi": "/masuk",
  "masukketuartstep1": "/masuk/ketua",
  "masukketuart": "/masuk/ketua/pin",
  "lupasanditerkirim": "/lupa-sandi/terkirim",
  "wargaberanda": "/warga/beranda",
  "wargamenu": "/warga/menu",
  "bantuanwarga": "/warga/bantuan",
  "wargakeluarga": "/warga/keluarga",
  "pilihjenispengajuan": "/warga/pilih-pengajuan",
  "laporkanmasalahlingkungan": "/warga/lapor",
  "sampaikanusulan": "/warga/usulan",
  "sampaikanusulanaktif": "/warga/usulan",
  "konfirmasibatalform": "/warga/konfirmasi-batal",
  "suratadministrasi": "/warga/surat",
  "wargapratinjausurat": "/warga/surat/pratinjau",
  "detailpengajuansurat": "/warga/surat/detail",
  "notifpengajuanterkirim": "/warga/pengajuan-terkirim",
  "pengajuansaya": "/warga/pengajuan",
  "detailpengajuan": "/warga/pengajuan/detail",
  "suarawarga": "/warga/suara",
  "detailsuarawarga": "/warga/suara/detail",
  "wargaagendart": "/warga/agenda",
  "wargaagendartjanuari": "/warga/agenda/januari",
  "detailpengumuman": "/warga/pengumuman",
  "usulkantopikrapat": "/warga/usulkan-topik",
  "adminringkasan": "/admin/ringkasan",
  "adminmenu": "/admin/menu",
  "admintanganipengajuan": "/admin/tangani",
  "admindetailpengajuan": "/admin/tangani/detail",
  "adminagendakehadiran": "/admin/agenda",
  "adminagendajanuari": "/admin/agenda/januari",
  "adminbuatagenda": "/admin/agenda/buat",
  "adminjadwalkantopik": "/admin/jadwalkan-topik",
  "admindatawarga": "/admin/data-warga",
  "admintambahwarga": "/admin/data-warga/tambah",
  "adminprofil": "/admin/profil",
  "adminnotiftersimpan": "/admin/tersimpan"
};

export const ROUTE_META = [
  {
    "path": "/",
    "role": "publik",
    "title": "Beranda Publik",
    "key": "home"
  },
  {
    "path": "/agenda-umum",
    "role": "publik",
    "title": "Detail Agenda Umum",
    "key": "agenda_umum"
  },
  {
    "path": "/masuk",
    "role": "publik",
    "title": "Masuk & Daftar",
    "key": "masuk"
  },
  {
    "path": "/daftar",
    "role": "publik",
    "title": "Daftar Akun Warga",
    "key": "daftar"
  },
  {
    "path": "/daftar/berhasil",
    "role": "publik",
    "title": "Pendaftaran Berhasil",
    "key": "daftar_berhasil"
  },
  {
    "path": "/lupa-sandi",
    "role": "publik",
    "title": "Lupa Kata Sandi",
    "key": "lupa_sandi"
  },
  {
    "path": "/lupa-sandi/terkirim",
    "role": "publik",
    "title": "Tautan Reset Terkirim",
    "key": "lupa_sandi_terkirim"
  },
  {
    "path": "/masuk/ketua",
    "role": "publik",
    "title": "Masuk Ketua RT — Email & Sandi",
    "key": "masuk_ketua"
  },
  {
    "path": "/masuk/ketua/pin",
    "role": "publik",
    "title": "Masuk Ketua RT — PIN",
    "key": "masuk_ketua_pin"
  },
  {
    "path": "/sesi-berakhir",
    "role": "publik",
    "title": "Sesi Berakhir & Akses Terbatas",
    "key": "sesi_berakhir"
  },
  {
    "path": "/warga/beranda",
    "role": "warga",
    "title": "Beranda Warga",
    "key": "warga_beranda"
  },
  {
    "path": "/warga/menu",
    "role": "warga",
    "title": "Menu Navigasi Warga",
    "key": "warga_menu"
  },
  {
    "path": "/warga/bantuan",
    "role": "warga",
    "title": "Bantuan & Peta Layanan",
    "key": "warga_bantuan"
  },
  {
    "path": "/warga/keluarga",
    "role": "warga",
    "title": "Data Keluarga",
    "key": "warga_keluarga"
  },
  {
    "path": "/warga/keluarga/perbaikan",
    "role": "warga",
    "title": "Ajukan Perbaikan Data Keluarga",
    "key": "warga_keluarga_perbaikan"
  },
  {
    "path": "/warga/pilih-pengajuan",
    "role": "warga",
    "title": "Pilih Jenis Pengajuan",
    "key": "warga_pilih_pengajuan"
  },
  {
    "path": "/warga/lapor",
    "role": "warga",
    "title": "Laporkan Masalah Lingkungan",
    "key": "warga_lapor"
  },
  {
    "path": "/warga/usulan",
    "role": "warga",
    "title": "Sampaikan Usulan",
    "key": "warga_usulan"
  },
  {
    "path": "/warga/konfirmasi-batal",
    "role": "warga",
    "title": "Konfirmasi Batal Pengisian",
    "key": "warga_konfirmasi_batal"
  },
  {
    "path": "/warga/surat",
    "role": "warga",
    "title": "Surat & Administrasi",
    "key": "warga_surat"
  },
  {
    "path": "/warga/surat/pratinjau",
    "role": "warga",
    "title": "Pratinjau Surat Pengantar RT",
    "key": "warga_surat_pratinjau"
  },
  {
    "path": "/warga/surat/detail",
    "role": "warga",
    "title": "Detail Pengajuan Surat",
    "key": "warga_surat_detail"
  },
  {
    "path": "/warga/pengajuan-terkirim",
    "role": "warga",
    "title": "Notifikasi Pengajuan Terkirim",
    "key": "warga_pengajuan_terkirim"
  },
  {
    "path": "/warga/pengajuan",
    "role": "warga",
    "title": "Pengajuan Saya",
    "key": "warga_pengajuan"
  },
  {
    "path": "/warga/pengajuan/detail",
    "role": "warga",
    "title": "Detail Pengajuan",
    "key": "warga_pengajuan_detail"
  },
  {
    "path": "/warga/suara",
    "role": "warga",
    "title": "Suara Warga",
    "key": "warga_suara"
  },
  {
    "path": "/warga/suara/detail",
    "role": "warga",
    "title": "Detail Laporan Suara Warga",
    "key": "warga_suara_detail"
  },
  {
    "path": "/warga/agenda",
    "role": "warga",
    "title": "Agenda RT",
    "key": "warga_agenda"
  },
  {
    "path": "/warga/agenda/januari",
    "role": "warga",
    "title": "Agenda RT — Januari 2027",
    "key": "warga_agenda_januari"
  },
  {
    "path": "/warga/pengumuman",
    "role": "warga",
    "title": "Detail Pengumuman",
    "key": "warga_pengumuman"
  },
  {
    "path": "/warga/rsvp",
    "role": "warga",
    "title": "Konfirmasi Kehadiran Rapat",
    "key": "warga_rsvp"
  },
  {
    "path": "/warga/kehadiran",
    "role": "warga",
    "title": "Daftar Kehadiran Rapat",
    "key": "warga_kehadiran"
  },
  {
    "path": "/warga/notulensi",
    "role": "warga",
    "title": "Arsip Notulensi Rapat",
    "key": "warga_notulensi"
  },
  {
    "path": "/warga/usulkan-topik",
    "role": "warga",
    "title": "Usulkan Topik Rapat",
    "key": "warga_usulkan_topik"
  },
  {
    "path": "/admin/ringkasan",
    "role": "admin",
    "title": "Meja Kerja Ketua RT",
    "key": "admin_ringkasan"
  },
  {
    "path": "/admin/menu",
    "role": "admin",
    "title": "Menu Navigasi Ketua RT",
    "key": "admin_menu"
  },
  {
    "path": "/admin/tangani",
    "role": "admin",
    "title": "Tangani Pengajuan",
    "key": "admin_tangani"
  },
  {
    "path": "/admin/tangani/detail",
    "role": "admin",
    "title": "Tindak Lanjut Pengajuan",
    "key": "admin_tangani_detail"
  },
  {
    "path": "/admin/agenda",
    "role": "admin",
    "title": "Agenda & Kehadiran",
    "key": "admin_agenda"
  },
  {
    "path": "/admin/agenda/januari",
    "role": "admin",
    "title": "Agenda — Januari 2027",
    "key": "admin_agenda_januari"
  },
  {
    "path": "/admin/agenda/detail",
    "role": "admin",
    "title": "Detail Agenda & Daftar Hadir",
    "key": "admin_agenda_detail"
  },
  {
    "path": "/admin/agenda/buat",
    "role": "admin",
    "title": "Buat Agenda RT",
    "key": "admin_agenda_buat"
  },
  {
    "path": "/admin/agenda/ubah",
    "role": "admin",
    "title": "Ubah Agenda RT",
    "key": "admin_agenda_ubah"
  },
  {
    "path": "/admin/notulensi",
    "role": "admin",
    "title": "Tulis/Ubah Notulensi Rapat",
    "key": "admin_notulensi"
  },
  {
    "path": "/admin/jadwalkan-topik",
    "role": "admin",
    "title": "Jadwalkan Topik ke Agenda",
    "key": "admin_jadwalkan_topik"
  },
  {
    "path": "/admin/data-warga",
    "role": "admin",
    "title": "Data Warga",
    "key": "admin_data_warga"
  },
  {
    "path": "/admin/data-warga/tambah",
    "role": "admin",
    "title": "Tambah Data Warga",
    "key": "admin_data_warga_tambah"
  },
  {
    "path": "/admin/data-warga/ubah",
    "role": "admin",
    "title": "Ubah Data Warga",
    "key": "admin_data_warga_ubah"
  },
  {
    "path": "/admin/profil",
    "role": "admin",
    "title": "Profil Pengurus",
    "key": "admin_profil"
  },
  {
    "path": "/admin/tersimpan",
    "role": "admin",
    "title": "Notifikasi Perubahan Tersimpan",
    "key": "admin_tersimpan"
  }
];
