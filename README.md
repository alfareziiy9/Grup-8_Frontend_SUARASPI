# SuaraSPI — Frontend (Realisasi Design Reference)

Portal warga **RT 14 / RW 13 Kelurahan Sidotopo Wetan, Surabaya**.

Proyek ini **merealisasikan penuh design reference SuaraSPI (178 screen Google Stitch)**
menjadi website React yang jalan — bukan sekadar mengganti tampilan. Seluruh 50 screen
kanonik (desktop + mobile digabung menjadi satu halaman responsif) dirender apa adanya
dari markup desain asli, lengkap dengan interaksi prototipe (dropdown, tab, pagination,
simulasi unduh .docx/.pdf, toggle sandi, modal sesi 401/403), dan dihubungkan dengan
React Router.

## Stack

- **React 18** + **React Router 6**
- **Vite 5** (dev server + build)
- **Tailwind CSS 3** — token desain (warna, tipografi, radius, spacing) diangkat
  **verbatim** dari export Stitch (`tailwind.config.cjs`), plugin `forms` +
  `container-queries` menyamai konfigurasi CDN Stitch.
- Font **Bricolage Grotesque / DM Sans / Space Mono** + ikon **Material Symbols**
  dimuat dari Google Fonts CDN (sama persis seperti desain asli — butuh koneksi internet
  saat dijalankan).

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
# atau
npm run build && npm run preview
```

## Arsitektur

Pendekatan: **fidelity-first**. Tiap screen desain dirender persis markup Stitch-nya,
sementara "otak" aplikasi (routing, role, sesi) dikelola React.

```
src/
  main.jsx                     # bootstrap React + Router + AuthProvider
  index.css                    # Tailwind + normalisasi ikon
  app/
    App.jsx                    # tabel route (50 screen) -> <StitchScreen/>
    StitchScreen.jsx           # render markup + jalankan script + navigasi router
    AuthContext.jsx            # kerangka sesi & role (authSession)
    screens.generated.js       # (otomatis) peta route -> markup + script
    links.generated.js         # (otomatis) peta nama-file Stitch -> route + metadata
  screens/
    <key>.html                 # (otomatis) body screen Stitch (markup asli)
    <key>.scripts.json         # (otomatis) blok <script> per screen (navigasi dipatch)
design-reference/              # dokumen desain asli (design system, developer notes)
build_app.py                   # generator: dari design-reference -> src/screens + peta
```

### Bagaimana markup & interaksi dipertahankan

- Markup `<body>` tiap screen diambil apa adanya → fidelity visual 1:1 dengan desain.
- Script interaksi bawaan Stitch (identik di semua screen) + script per-halaman
  dijalankan sebagai elemen `<script>` nyata agar fungsi `onclick` inline
  (mis. `switchBantuanTab`, `setAgendaMode`) tetap berfungsi.
- Navigasi diarahkan ulang ke router: `window.location.href = "..Foo.html"` dipatch
  menjadi `window.__spiNav(...)`, dan setiap klik `<a href="..*.html">` diintersepsi
  lalu diubah menjadi perpindahan route (tanpa reload penuh). Varian `*-mobile`
  dipetakan ke route responsif yang sama.
- Deteksi role (`warga` / `admin`) memakai `window.__spiRole` dari metadata route,
  bukan dari pathname.

### Regenerasi screen

Jika design reference diperbarui, jalankan ulang generator (sesuaikan path `SRC`
di `build_app.py`):

```bash
python3 build_app.py
```

## Peta Route (ringkas)

- **Publik/Auth:** `/`, `/agenda-umum`, `/masuk`, `/daftar`, `/daftar/berhasil`,
  `/lupa-sandi`, `/lupa-sandi/terkirim`, `/masuk/ketua`, `/masuk/ketua/pin`,
  `/sesi-berakhir`
- **Warga:** `/warga/beranda`, `/warga/menu`, `/warga/bantuan`, `/warga/keluarga`,
  `/warga/keluarga/perbaikan`, `/warga/pilih-pengajuan`, `/warga/lapor`,
  `/warga/usulan`, `/warga/konfirmasi-batal`, `/warga/surat`, `/warga/surat/pratinjau`,
  `/warga/surat/detail`, `/warga/pengajuan-terkirim`, `/warga/pengajuan`,
  `/warga/pengajuan/detail`, `/warga/suara`, `/warga/suara/detail`, `/warga/agenda`,
  `/warga/agenda/januari`, `/warga/pengumuman`, `/warga/rsvp`, `/warga/kehadiran`,
  `/warga/notulensi`, `/warga/usulkan-topik`
- **Ketua RT:** `/admin/ringkasan`, `/admin/menu`, `/admin/tangani`,
  `/admin/tangani/detail`, `/admin/agenda`, `/admin/agenda/januari`,
  `/admin/agenda/detail`, `/admin/agenda/buat`, `/admin/agenda/ubah`,
  `/admin/notulensi`, `/admin/jadwalkan-topik`, `/admin/data-warga`,
  `/admin/data-warga/tambah`, `/admin/data-warga/ubah`, `/admin/profil`,
  `/admin/tersimpan`

Daftar lengkap + metadata ada di `src/app/links.generated.js` (`ROUTE_META`).

## Catatan integrasi backend (`API CONTRACT NEEDED`)

Sesuai `design-reference/suaraspi_developer_notes_interaksi.md`, titik berikut masih
berupa simulasi frontend dan menunggu kontrak API resmi:

- Autentikasi warga + login 2-langkah Ketua RT (email/sandi + PIN), refresh sesi
  (401) & otorisasi role (403).
- Generasi **Berita Acara (.docx)** dan **Surat Pengantar (.pdf)** — saat ini
  disimulasikan state loading/success/error.
- Pagination + search + filter **Data Warga** (34 KK) — saat ini memakai data contoh
  di sisi browser.
- CRUD pengajuan, tindak lanjut, agenda/RSVP, notulensi, unggah bukti foto.

`AuthContext` disiapkan sebagai kerangka; semua screen tetap dapat dibuka tanpa login
agar design reference bisa ditinjau penuh. Pasang route guard di sini saat auth nyata
sudah tersedia.

## Keterbatasan yang diketahui

- Beberapa gambar ilustrasi memakai URL Google (lh3.googleusercontent.com) dari export
  Stitch; bila tautannya kedaluwarsa, ganti dengan aset lokal.
- Ikon & font dimuat dari CDN Google (butuh internet) — sama seperti desain asli.
