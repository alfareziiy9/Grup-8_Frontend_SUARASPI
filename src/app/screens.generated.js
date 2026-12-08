// DIBANGKITKAN OTOMATIS oleh build_app.py — jangan diedit manual.
// Markup = body screen Stitch asli; SCRIPTS = script halaman + interaksi (navigasi sudah dipatch).
import h_home from "../screens/home.html?raw";
import s_home from "../screens/home.scripts.json";
import h_agenda_umum from "../screens/agenda_umum.html?raw";
import s_agenda_umum from "../screens/agenda_umum.scripts.json";
import h_masuk from "../screens/masuk.html?raw";
import s_masuk from "../screens/masuk.scripts.json";
import h_daftar from "../screens/daftar.html?raw";
import s_daftar from "../screens/daftar.scripts.json";
import h_daftar_berhasil from "../screens/daftar_berhasil.html?raw";
import s_daftar_berhasil from "../screens/daftar_berhasil.scripts.json";
import h_lupa_sandi from "../screens/lupa_sandi.html?raw";
import s_lupa_sandi from "../screens/lupa_sandi.scripts.json";
import h_lupa_sandi_terkirim from "../screens/lupa_sandi_terkirim.html?raw";
import s_lupa_sandi_terkirim from "../screens/lupa_sandi_terkirim.scripts.json";
import h_masuk_ketua from "../screens/masuk_ketua.html?raw";
import s_masuk_ketua from "../screens/masuk_ketua.scripts.json";
import h_masuk_ketua_pin from "../screens/masuk_ketua_pin.html?raw";
import s_masuk_ketua_pin from "../screens/masuk_ketua_pin.scripts.json";
import h_sesi_berakhir from "../screens/sesi_berakhir.html?raw";
import s_sesi_berakhir from "../screens/sesi_berakhir.scripts.json";
import h_warga_beranda from "../screens/warga_beranda.html?raw";
import s_warga_beranda from "../screens/warga_beranda.scripts.json";
import h_warga_menu from "../screens/warga_menu.html?raw";
import s_warga_menu from "../screens/warga_menu.scripts.json";
import h_warga_bantuan from "../screens/warga_bantuan.html?raw";
import s_warga_bantuan from "../screens/warga_bantuan.scripts.json";
import h_warga_keluarga from "../screens/warga_keluarga.html?raw";
import s_warga_keluarga from "../screens/warga_keluarga.scripts.json";
import h_warga_keluarga_perbaikan from "../screens/warga_keluarga_perbaikan.html?raw";
import s_warga_keluarga_perbaikan from "../screens/warga_keluarga_perbaikan.scripts.json";
import h_warga_pilih_pengajuan from "../screens/warga_pilih_pengajuan.html?raw";
import s_warga_pilih_pengajuan from "../screens/warga_pilih_pengajuan.scripts.json";
import h_warga_lapor from "../screens/warga_lapor.html?raw";
import s_warga_lapor from "../screens/warga_lapor.scripts.json";
import h_warga_usulan from "../screens/warga_usulan.html?raw";
import s_warga_usulan from "../screens/warga_usulan.scripts.json";
import h_warga_konfirmasi_batal from "../screens/warga_konfirmasi_batal.html?raw";
import s_warga_konfirmasi_batal from "../screens/warga_konfirmasi_batal.scripts.json";
import h_warga_surat from "../screens/warga_surat.html?raw";
import s_warga_surat from "../screens/warga_surat.scripts.json";
import h_warga_surat_pratinjau from "../screens/warga_surat_pratinjau.html?raw";
import s_warga_surat_pratinjau from "../screens/warga_surat_pratinjau.scripts.json";
import h_warga_surat_detail from "../screens/warga_surat_detail.html?raw";
import s_warga_surat_detail from "../screens/warga_surat_detail.scripts.json";
import h_warga_pengajuan_terkirim from "../screens/warga_pengajuan_terkirim.html?raw";
import s_warga_pengajuan_terkirim from "../screens/warga_pengajuan_terkirim.scripts.json";
import h_warga_pengajuan from "../screens/warga_pengajuan.html?raw";
import s_warga_pengajuan from "../screens/warga_pengajuan.scripts.json";
import h_warga_pengajuan_detail from "../screens/warga_pengajuan_detail.html?raw";
import s_warga_pengajuan_detail from "../screens/warga_pengajuan_detail.scripts.json";
import h_warga_suara from "../screens/warga_suara.html?raw";
import s_warga_suara from "../screens/warga_suara.scripts.json";
import h_warga_suara_detail from "../screens/warga_suara_detail.html?raw";
import s_warga_suara_detail from "../screens/warga_suara_detail.scripts.json";
import h_warga_agenda from "../screens/warga_agenda.html?raw";
import s_warga_agenda from "../screens/warga_agenda.scripts.json";
import h_warga_agenda_januari from "../screens/warga_agenda_januari.html?raw";
import s_warga_agenda_januari from "../screens/warga_agenda_januari.scripts.json";
import h_warga_pengumuman from "../screens/warga_pengumuman.html?raw";
import s_warga_pengumuman from "../screens/warga_pengumuman.scripts.json";
import h_warga_rsvp from "../screens/warga_rsvp.html?raw";
import s_warga_rsvp from "../screens/warga_rsvp.scripts.json";
import h_warga_kehadiran from "../screens/warga_kehadiran.html?raw";
import s_warga_kehadiran from "../screens/warga_kehadiran.scripts.json";
import h_warga_notulensi from "../screens/warga_notulensi.html?raw";
import s_warga_notulensi from "../screens/warga_notulensi.scripts.json";
import h_warga_usulkan_topik from "../screens/warga_usulkan_topik.html?raw";
import s_warga_usulkan_topik from "../screens/warga_usulkan_topik.scripts.json";
import h_admin_ringkasan from "../screens/admin_ringkasan.html?raw";
import s_admin_ringkasan from "../screens/admin_ringkasan.scripts.json";
import h_admin_menu from "../screens/admin_menu.html?raw";
import s_admin_menu from "../screens/admin_menu.scripts.json";
import h_admin_tangani from "../screens/admin_tangani.html?raw";
import s_admin_tangani from "../screens/admin_tangani.scripts.json";
import h_admin_tangani_detail from "../screens/admin_tangani_detail.html?raw";
import s_admin_tangani_detail from "../screens/admin_tangani_detail.scripts.json";
import h_admin_agenda from "../screens/admin_agenda.html?raw";
import s_admin_agenda from "../screens/admin_agenda.scripts.json";
import h_admin_agenda_januari from "../screens/admin_agenda_januari.html?raw";
import s_admin_agenda_januari from "../screens/admin_agenda_januari.scripts.json";
import h_admin_agenda_detail from "../screens/admin_agenda_detail.html?raw";
import s_admin_agenda_detail from "../screens/admin_agenda_detail.scripts.json";
import h_admin_agenda_buat from "../screens/admin_agenda_buat.html?raw";
import s_admin_agenda_buat from "../screens/admin_agenda_buat.scripts.json";
import h_admin_agenda_ubah from "../screens/admin_agenda_ubah.html?raw";
import s_admin_agenda_ubah from "../screens/admin_agenda_ubah.scripts.json";
import h_admin_notulensi from "../screens/admin_notulensi.html?raw";
import s_admin_notulensi from "../screens/admin_notulensi.scripts.json";
import h_admin_jadwalkan_topik from "../screens/admin_jadwalkan_topik.html?raw";
import s_admin_jadwalkan_topik from "../screens/admin_jadwalkan_topik.scripts.json";
import h_admin_data_warga from "../screens/admin_data_warga.html?raw";
import s_admin_data_warga from "../screens/admin_data_warga.scripts.json";
import h_admin_data_warga_tambah from "../screens/admin_data_warga_tambah.html?raw";
import s_admin_data_warga_tambah from "../screens/admin_data_warga_tambah.scripts.json";
import h_admin_data_warga_ubah from "../screens/admin_data_warga_ubah.html?raw";
import s_admin_data_warga_ubah from "../screens/admin_data_warga_ubah.scripts.json";
import h_admin_profil from "../screens/admin_profil.html?raw";
import s_admin_profil from "../screens/admin_profil.scripts.json";
import h_admin_tersimpan from "../screens/admin_tersimpan.html?raw";
import s_admin_tersimpan from "../screens/admin_tersimpan.scripts.json";

export const SCREENS = {
  "/": h_home,
  "/agenda-umum": h_agenda_umum,
  "/masuk": h_masuk,
  "/daftar": h_daftar,
  "/daftar/berhasil": h_daftar_berhasil,
  "/lupa-sandi": h_lupa_sandi,
  "/lupa-sandi/terkirim": h_lupa_sandi_terkirim,
  "/masuk/ketua": h_masuk_ketua,
  "/masuk/ketua/pin": h_masuk_ketua_pin,
  "/sesi-berakhir": h_sesi_berakhir,
  "/warga/beranda": h_warga_beranda,
  "/warga/menu": h_warga_menu,
  "/warga/bantuan": h_warga_bantuan,
  "/warga/keluarga": h_warga_keluarga,
  "/warga/keluarga/perbaikan": h_warga_keluarga_perbaikan,
  "/warga/pilih-pengajuan": h_warga_pilih_pengajuan,
  "/warga/lapor": h_warga_lapor,
  "/warga/usulan": h_warga_usulan,
  "/warga/konfirmasi-batal": h_warga_konfirmasi_batal,
  "/warga/surat": h_warga_surat,
  "/warga/surat/pratinjau": h_warga_surat_pratinjau,
  "/warga/surat/detail": h_warga_surat_detail,
  "/warga/pengajuan-terkirim": h_warga_pengajuan_terkirim,
  "/warga/pengajuan": h_warga_pengajuan,
  "/warga/pengajuan/detail": h_warga_pengajuan_detail,
  "/warga/suara": h_warga_suara,
  "/warga/suara/detail": h_warga_suara_detail,
  "/warga/agenda": h_warga_agenda,
  "/warga/agenda/januari": h_warga_agenda_januari,
  "/warga/pengumuman": h_warga_pengumuman,
  "/warga/rsvp": h_warga_rsvp,
  "/warga/kehadiran": h_warga_kehadiran,
  "/warga/notulensi": h_warga_notulensi,
  "/warga/usulkan-topik": h_warga_usulkan_topik,
  "/admin/ringkasan": h_admin_ringkasan,
  "/admin/menu": h_admin_menu,
  "/admin/tangani": h_admin_tangani,
  "/admin/tangani/detail": h_admin_tangani_detail,
  "/admin/agenda": h_admin_agenda,
  "/admin/agenda/januari": h_admin_agenda_januari,
  "/admin/agenda/detail": h_admin_agenda_detail,
  "/admin/agenda/buat": h_admin_agenda_buat,
  "/admin/agenda/ubah": h_admin_agenda_ubah,
  "/admin/notulensi": h_admin_notulensi,
  "/admin/jadwalkan-topik": h_admin_jadwalkan_topik,
  "/admin/data-warga": h_admin_data_warga,
  "/admin/data-warga/tambah": h_admin_data_warga_tambah,
  "/admin/data-warga/ubah": h_admin_data_warga_ubah,
  "/admin/profil": h_admin_profil,
  "/admin/tersimpan": h_admin_tersimpan,
};

export const SCRIPTS = {
  "/": s_home,
  "/agenda-umum": s_agenda_umum,
  "/masuk": s_masuk,
  "/daftar": s_daftar,
  "/daftar/berhasil": s_daftar_berhasil,
  "/lupa-sandi": s_lupa_sandi,
  "/lupa-sandi/terkirim": s_lupa_sandi_terkirim,
  "/masuk/ketua": s_masuk_ketua,
  "/masuk/ketua/pin": s_masuk_ketua_pin,
  "/sesi-berakhir": s_sesi_berakhir,
  "/warga/beranda": s_warga_beranda,
  "/warga/menu": s_warga_menu,
  "/warga/bantuan": s_warga_bantuan,
  "/warga/keluarga": s_warga_keluarga,
  "/warga/keluarga/perbaikan": s_warga_keluarga_perbaikan,
  "/warga/pilih-pengajuan": s_warga_pilih_pengajuan,
  "/warga/lapor": s_warga_lapor,
  "/warga/usulan": s_warga_usulan,
  "/warga/konfirmasi-batal": s_warga_konfirmasi_batal,
  "/warga/surat": s_warga_surat,
  "/warga/surat/pratinjau": s_warga_surat_pratinjau,
  "/warga/surat/detail": s_warga_surat_detail,
  "/warga/pengajuan-terkirim": s_warga_pengajuan_terkirim,
  "/warga/pengajuan": s_warga_pengajuan,
  "/warga/pengajuan/detail": s_warga_pengajuan_detail,
  "/warga/suara": s_warga_suara,
  "/warga/suara/detail": s_warga_suara_detail,
  "/warga/agenda": s_warga_agenda,
  "/warga/agenda/januari": s_warga_agenda_januari,
  "/warga/pengumuman": s_warga_pengumuman,
  "/warga/rsvp": s_warga_rsvp,
  "/warga/kehadiran": s_warga_kehadiran,
  "/warga/notulensi": s_warga_notulensi,
  "/warga/usulkan-topik": s_warga_usulkan_topik,
  "/admin/ringkasan": s_admin_ringkasan,
  "/admin/menu": s_admin_menu,
  "/admin/tangani": s_admin_tangani,
  "/admin/tangani/detail": s_admin_tangani_detail,
  "/admin/agenda": s_admin_agenda,
  "/admin/agenda/januari": s_admin_agenda_januari,
  "/admin/agenda/detail": s_admin_agenda_detail,
  "/admin/agenda/buat": s_admin_agenda_buat,
  "/admin/agenda/ubah": s_admin_agenda_ubah,
  "/admin/notulensi": s_admin_notulensi,
  "/admin/jadwalkan-topik": s_admin_jadwalkan_topik,
  "/admin/data-warga": s_admin_data_warga,
  "/admin/data-warga/tambah": s_admin_data_warga_tambah,
  "/admin/data-warga/ubah": s_admin_data_warga_ubah,
  "/admin/profil": s_admin_profil,
  "/admin/tersimpan": s_admin_tersimpan,
};
