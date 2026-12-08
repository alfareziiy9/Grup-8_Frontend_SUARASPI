# SUARASPI — Frontend

Antarmuka web untuk **SUARASPI**, platform layanan digital warga tingkat RT (default: **RT 14 RW 13, Kelurahan Sidotopo Wetan, Kecamatan Kenjeran, Kota Surabaya**) untuk penyampaian aspirasi lingkungan, pengajuan surat pengantar pribadi, agenda rapat RT, dan manajemen Data Kartu Keluarga (KK).

- **Website**: [https://suaraspi.web.id](https://suaraspi.web.id)

---

## Teknologi

- **React 19** & **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite` — tanpa `postcss.config`)
- **Framer Motion** & **Lucide React**

---

## Halaman Utama

| Rute | Keterangan |
| :--- | :--- |
| `/` atau `/beranda` | Beranda publik, lacak tiket cepat, ringkasan statistik, dan agenda terdekat |
| `/laporan` | Daftar laporan lingkungan publik beserta filter, dukungan, dan detail progres |
| `/kirim` | Formulir laporan lingkungan (publik/anonim) & permohonan surat pengantar (privat, wajib tertaut KK) |
| `/lacak` | Pelacakan status dan keputusan akhir menggunakan kode tiket |
| `/kegiatan` | Jadwal rapat terbuka, kerja bakti, dan notulensi RT |
| `/transparansi` | Ringkasan transparansi tindak lanjut laporan warga |
| `/login` | Masuk/daftar Warga (Nomor WA) & masuk Pengurus RT (2 tahap: Email/Password + PIN 6 digit) |
| `/warga` | Portal Warga: Data KK, riwayat laporan & surat pribadi, serta notifikasi |
| `/admin` | Dashboard Pengurus RT: kelola laporan, Data KK & impor Excel/CSV, rapat, kategori, dan profil RT |

---

## Menjalankan di Lokal

1. **Instal dependensi**
   ```bash
   npm install
   ```

2. **Atur environment variable**
   Salin `.env.example` menjadi `.env`, lalu sesuaikan URL Backend API:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. **Jalankan mode pengembangan**
   ```bash
   npm run dev
   ```
   Aplikasi berjalan di `http://localhost:5173`.

4. **Build produksi**
   ```bash
   npm run build
   ```

---

## Deployment (Vercel)

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_URL` = `https://api.suaraspi.web.id/api` *(tanpa garis miring di akhir)*
- Routing SPA sudah ditangani otomatis melalui `vercel.json`.
