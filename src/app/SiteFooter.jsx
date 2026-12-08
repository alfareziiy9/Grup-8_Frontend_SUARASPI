import { Link } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

const LINKS = {
  publik: [
    { to: "/", label: "Beranda" },
    { to: "/agenda-umum", label: "Agenda Umum" },
    { to: "/masuk", label: "Masuk Warga" },
    { to: "/masuk/ketua", label: "Masuk Pengurus" },
  ],
  warga: [
    { to: "/warga/beranda", label: "Beranda" },
    { to: "/warga/suara", label: "Suara Warga" },
    { to: "/warga/agenda", label: "Agenda RT" },
    { to: "/warga/pengajuan", label: "Pengajuan Saya" },
    { to: "/warga/bantuan", label: "Bantuan" },
  ],
  pengurus: [
    { to: "/admin/ringkasan", label: "Meja Kerja" },
    { to: "/admin/tangani", label: "Tangani Pengajuan" },
    { to: "/admin/agenda", label: "Agenda & Kehadiran" },
    { to: "/admin/data-warga", label: "Data Warga" },
    { to: "/admin/profil", label: "Profil Pengurus" },
  ],
};

export default function SiteFooter() {
  const { role, isManager } = useAuth();
  const group = isManager ? "pengurus" : role === "warga" ? "warga" : "publik";
  const nav = LINKS[group];
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-light-primary-container text-primary-soft">
      <div className="mx-auto max-w-6xl px-gutter-lg py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-light-primary-container">
                <span className="material-symbols-outlined" aria-hidden="true">forum</span>
              </span>
              <span className="font-display text-2xl font-extrabold text-white">SuaraSPI</span>
            </div>
            <p className="mt-4 max-w-sm font-body text-body-md leading-relaxed text-primary-soft/80">
              Portal warga RT 14 / RW 13 Kelurahan Sidotopo Wetan, Surabaya. Satu pintu untuk
              lapor, mengurus surat, mengikuti agenda, dan bersuara untuk lingkungan.
            </p>
          </div>

          {/* Navigasi */}
          <nav className="md:col-span-3" aria-label="Navigasi footer">
            <h3 className="font-label text-label-md uppercase tracking-wide text-primary-soft/60">
              Navigasi
            </h3>
            <ul className="mt-4 space-y-2">
              {nav.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="font-body text-body-md text-primary-soft/90 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Kontak */}
          <div className="md:col-span-4">
            <h3 className="font-label text-label-md uppercase tracking-wide text-primary-soft/60">
              Sekretariat RT
            </h3>
            <ul className="mt-4 space-y-3 font-body text-body-md text-primary-soft/90">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">location_on</span>
                <span>Balai RT 14 / RW 13, Sidotopo Wetan, Kec. Semampir, Surabaya</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">schedule</span>
                <span>Layanan administrasi: Senin–Jumat, 16.00–20.00 WIB</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">mail</span>
                <span>sekretariat.rt14rw13@sidotopowetan.id</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-primary-soft/20 pt-6 text-center sm:flex-row sm:text-left">
          <p className="font-body text-body-sm text-primary-soft/70">
            © {year} RT 14 / RW 13 Sidotopo Wetan. Dibuat untuk pelayanan warga.
          </p>
          <p className="font-body text-body-sm text-primary-soft/60">
            SuaraSPI — Suara Warga, Solusi Bersama.
          </p>
        </div>
      </div>
    </footer>
  );
}
