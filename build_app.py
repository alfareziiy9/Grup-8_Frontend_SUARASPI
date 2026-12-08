#!/usr/bin/env python3
import os, re, json, sys

import os as _os
SRC = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "design-reference")
APP = _os.path.dirname(_os.path.abspath(__file__))
SCREENS_DIR = os.path.join(APP, "src", "screens")

ROUTES = [
    # Publik + Auth
    ("/",                         "suaraspi_rt_14_landing_page",                  "publik", "Beranda Publik"),
    ("/agenda-umum",              "suaraspi_detail_agenda_04_des_jadwal_rt",      "publik", "Detail Agenda Umum"),
    ("/masuk",                    "suaraspi_masuk_daftar_akun",                   "publik", "Masuk & Daftar"),
    ("/daftar",                   "suaraspi_daftar_warga_baru",                   "publik", "Daftar Akun Warga"),
    ("/daftar/berhasil",          "suaraspi_pendaftaran_warga_berhasil",          "publik", "Pendaftaran Berhasil"),
    ("/lupa-sandi",               "suaraspi_lupa_kata_sandi",                     "publik", "Lupa Kata Sandi"),
    ("/lupa-sandi/terkirim",      "suaraspi_tautan_reset_terkirim",               "publik", "Tautan Reset Terkirim"),
    ("/masuk/ketua",              "suaraspi_masuk_ketua_rt_langkah_1_email_sandi","publik", "Masuk Ketua RT — Email & Sandi"),
    ("/masuk/ketua/pin",          "suaraspi_masuk_ketua_rt_pin_6_digit",          "publik", "Masuk Ketua RT — PIN"),
    ("/sesi-berakhir",            "suaraspi_sesi_berakhir_akses_terbatas",        "publik", "Sesi Berakhir & Akses Terbatas"),
    # Warga
    ("/warga/beranda",            "suaraspi_warga_beranda",                       "warga",  "Beranda Warga"),
    ("/warga/menu",               "suaraspi_warga_menu_navigasi_mobile",          "warga",  "Menu Navigasi Warga"),
    ("/warga/bantuan",            "suaraspi_warga_bantuan_peta_layanan",          "warga",  "Bantuan & Peta Layanan"),
    ("/warga/keluarga",           "suaraspi_warga_data_keluarga",                 "warga",  "Data Keluarga"),
    ("/warga/keluarga/perbaikan", "suaraspi_warga_ajukan_perbaikan_data_keluarga","warga",  "Ajukan Perbaikan Data Keluarga"),
    ("/warga/pilih-pengajuan",    "suaraspi_warga_pilih_jenis_laporan_pengajuan", "warga",  "Pilih Jenis Pengajuan"),
    ("/warga/lapor",              "suaraspi_warga_laporkan_masalah_lingkungan",   "warga",  "Laporkan Masalah Lingkungan"),
    ("/warga/usulan",             "suaraspi_warga_sampaikan_usulan",              "warga",  "Sampaikan Usulan"),
    ("/warga/konfirmasi-batal",   "suaraspi_warga_konfirmasi_batal_form",         "warga",  "Konfirmasi Batal Pengisian"),
    ("/warga/surat",              "suaraspi_warga_surat_administrasi",            "warga",  "Surat & Administrasi"),
    ("/warga/surat/pratinjau",    "suaraspi_warga_pratinjau_surat_pengantar_rt",  "warga",  "Pratinjau Surat Pengantar RT"),
    ("/warga/surat/detail",       "suaraspi_warga_detail_pengajuan_surat",        "warga",  "Detail Pengajuan Surat"),
    ("/warga/pengajuan-terkirim", "suaraspi_warga_notifikasi_pengajuan_terkirim", "warga",  "Notifikasi Pengajuan Terkirim"),
    ("/warga/pengajuan",          "suaraspi_warga_pengajuan_saya",                "warga",  "Pengajuan Saya"),
    ("/warga/pengajuan/detail",   "suaraspi_warga_detail_pengajuan",              "warga",  "Detail Pengajuan"),
    ("/warga/suara",              "suaraspi_warga_suara_warga",                   "warga",  "Suara Warga"),
    ("/warga/suara/detail",       "suaraspi_warga_detail_laporan_lihat_proses",   "warga",  "Detail Laporan Suara Warga"),
    ("/warga/agenda",             "suaraspi_warga_agenda_rt",                     "warga",  "Agenda RT"),
    ("/warga/agenda/januari",     "suaraspi_warga_agenda_rt_januari_2027",        "warga",  "Agenda RT — Januari 2027"),
    ("/warga/pengumuman",         "suaraspi_warga_detail_pengumuman",             "warga",  "Detail Pengumuman"),
    ("/warga/rsvp",               "suaraspi_warga_konfirmasi_kehadiran_rapat",    "warga",  "Konfirmasi Kehadiran Rapat"),
    ("/warga/kehadiran",          "suaraspi_warga_daftar_kehadiran_rapat",        "warga",  "Daftar Kehadiran Rapat"),
    ("/warga/notulensi",          "suaraspi_warga_arsip_notulensi_rapat",         "warga",  "Arsip Notulensi Rapat"),
    ("/warga/usulkan-topik",      "suaraspi_warga_usulkan_topik_rapat",           "warga",  "Usulkan Topik Rapat"),
    # Admin (Ketua RT)
    ("/admin/ringkasan",          "suaraspi_ketua_rt_ringkasan",                  "admin",  "Meja Kerja Ketua RT"),
    ("/admin/menu",               "suaraspi_ketua_rt_menu_navigasi_mobile",       "admin",  "Menu Navigasi Ketua RT"),
    ("/admin/tangani",            "suaraspi_ketua_rt_tangani_pengajuan",          "admin",  "Tangani Pengajuan"),
    ("/admin/tangani/detail",     "suaraspi_ketua_rt_tindak_lanjut_pengajuan",    "admin",  "Tindak Lanjut Pengajuan"),
    ("/admin/agenda",             "suaraspi_ketua_rt_agenda_kehadiran",           "admin",  "Agenda & Kehadiran"),
    ("/admin/agenda/januari",     "suaraspi_ketua_rt_agenda_januari_2027",        "admin",  "Agenda — Januari 2027"),
    ("/admin/agenda/detail",      "suaraspi_ketua_rt_detail_agenda_kehadiran",    "admin",  "Detail Agenda & Daftar Hadir"),
    ("/admin/agenda/buat",        "suaraspi_ketua_rt_buat_ubah_agenda_rt",        "admin",  "Buat Agenda RT"),
    ("/admin/agenda/ubah",        "suaraspi_ketua_rt_ubah_agenda_rt",             "admin",  "Ubah Agenda RT"),
    ("/admin/notulensi",          "suaraspi_ketua_rt_tulis_edit_notulensi_rapat", "admin",  "Tulis/Ubah Notulensi Rapat"),
    ("/admin/jadwalkan-topik",    "suaraspi_ketua_rt_jadwalkan_topik_ke_agenda",  "admin",  "Jadwalkan Topik ke Agenda"),
    ("/admin/data-warga",         "suaraspi_ketua_rt_data_warga",                 "admin",  "Data Warga"),
    ("/admin/data-warga/tambah",  "suaraspi_ketua_rt_tambah_data_warga",          "admin",  "Tambah Data Warga"),
    ("/admin/data-warga/ubah",    "suaraspi_ketua_rt_ubah_data_warga",            "admin",  "Ubah Data Warga"),
    ("/admin/profil",             "suaraspi_ketua_rt_profil_pengurus",            "admin",  "Profil Pengurus"),
    ("/admin/tersimpan",          "suaraspi_ketua_rt_notifikasi_perubahan_tersimpan","admin","Notifikasi Perubahan Tersimpan"),
]
FILE_TO_ROUTE = {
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
    "adminnotiftersimpan": "/admin/tersimpan",
}

def slug_for(path):
    if path == "/":
        return "home"
    return path.strip("/").replace("/", "_").replace("-", "_")

def extract(html):
    bm = re.search(r"<body[^>]*>", html, re.I)
    body_start = bm.end()
    be = html.rfind("</body>")
    region = html[body_start:be if be != -1 else len(html)]
    # markup = sampai <script> pertama; scripts = seluruh blok <script>...</script>
    first_script = re.search(r"<script", region, re.I)
    if first_script:
        markup = region[:first_script.start()]
        tail = region[first_script.start():]
    else:
        markup, tail = region, ""
    scripts = re.findall(r"<script\b[^>]*>(.*?)</script>", tail, re.S | re.I)
    # buang script yang hanya punya src (tidak ada di tail biasanya)
    blocks = [s for s in scripts if s.strip()]
    return markup, blocks

def dedupe_footers(m):
    """Export Stitch sesekali menduplikasi blok <footer> (id sama, glitch).
    Pertahankan kemunculan pertama, buang duplikat identik berikutnya."""
    blocks = list(re.finditer(r"<footer\b.*?</footer>", m, re.S | re.I))
    if len(blocks) < 2:
        return m
    seen = set()
    to_remove = [] 
    for mb in blocks:
        norm = re.sub(r"\s+", " ", mb.group(0)).strip()
        if norm in seen:
            to_remove.append((mb.start(), mb.end()))
        else:
            seen.add(norm)
    for start, end in reversed(to_remove):
        m = m[:start] + m[end:]
    return m

def transform_markup(m):
    m = m.replace("min-h-[1024px]", "min-h-screen").replace("min-h-[884px]", "min-h-screen")
    m = re.sub(r'\s*data-stitch-vh="[^"]*"', "", m)
    m = dedupe_footers(m)
    return m.strip()

def transform_script(s):
    if not s.strip():
        return ""
    # deteksi role via flag global, bukan pathname
    s = s.replace('var isAdmin = path.indexOf("/admin-") !== -1;',
                  'var isAdmin = (window.__spiRole === "admin");')
    s = s.replace('var isWarga = path.indexOf("/warga-") !== -1;',
                  'var isWarga = (window.__spiRole === "warga");')
    s = s.replace('var isMobile = path.indexOf("-mobile") !== -1;',
                  'var isMobile = false;')
    # navigasi -> router
    s = re.sub(r"window\.location\.href\s*=\s*([^;]*);",
               r"window.__spiNav(\1);", s, flags=re.S)
    return s.strip()

def main():
    os.makedirs(SCREENS_DIR, exist_ok=True)
    missing = []
    imports, screen_entries, script_entries, meta = [], [], [], []
    for i, (path, d, role, title) in enumerate(ROUTES):
        p = os.path.join(SRC, d, "code.html")
        if not os.path.isfile(p):
            missing.append((path, d))
            continue
        html = open(p, encoding="utf-8", errors="replace").read()
        markup, blocks = extract(html)
        markup = transform_markup(markup)
        blocks = [transform_script(b) for b in blocks]
        key = slug_for(path)
        open(os.path.join(SCREENS_DIR, key + ".html"), "w", encoding="utf-8").write(markup)
        with open(os.path.join(SCREENS_DIR, key + ".scripts.json"), "w", encoding="utf-8") as sf:
            json.dump(blocks, sf, ensure_ascii=False)
        hv, sv = f"h_{key}", f"s_{key}"
        imports.append(f'import {hv} from "../screens/{key}.html?raw";')
        imports.append(f'import {sv} from "../screens/{key}.scripts.json";')
        screen_entries.append(f'  {json.dumps(path)}: {hv},')
        script_entries.append(f'  {json.dumps(path)}: {sv},')
        meta.append({"path": path, "role": role, "title": title, "key": key})

    gen = os.path.join(APP, "src", "app")
    os.makedirs(gen, exist_ok=True)
    with open(os.path.join(gen, "screens.generated.js"), "w", encoding="utf-8") as f:
        f.write("// DIBANGKITKAN OTOMATIS oleh build_app.py — jangan diedit manual.\n")
        f.write("// Markup = body screen Stitch asli; SCRIPTS = script halaman + interaksi (navigasi sudah dipatch).\n")
        f.write("\n".join(imports))
        f.write("\n\nexport const SCREENS = {\n" + "\n".join(screen_entries) + "\n};\n")
        f.write("\nexport const SCRIPTS = {\n" + "\n".join(script_entries) + "\n};\n")

    with open(os.path.join(gen, "links.generated.js"), "w", encoding="utf-8") as f:
        f.write("// DIBANGKITKAN OTOMATIS oleh build_app.py — jangan diedit manual.\n")
        f.write("export const FILE_TO_ROUTE = " + json.dumps(FILE_TO_ROUTE, indent=2) + ";\n\n")
        f.write("export const ROUTE_META = " + json.dumps(meta, ensure_ascii=False, indent=2) + ";\n")

    print(f"Routes tertulis: {len(meta)}")
    if missing:
        print("TIDAK DITEMUKAN:")
        for path, d in missing:
            print("  ", path, "<-", d)

if __name__ == "__main__":
    main()
