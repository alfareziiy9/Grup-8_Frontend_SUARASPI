import { Link } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { homeForRole } from "../services/authService.js";

export default function NotFound() {
  const { isAuthenticated, role } = useAuth();
  const home = isAuthenticated ? homeForRole(role) : "/";
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-light-surface px-gutter-lg text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary-soft text-light-primary">
        <span className="material-symbols-outlined text-[40px]" aria-hidden="true">travel_explore</span>
      </span>
      <p className="mt-6 font-display text-6xl font-extrabold text-light-primary">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-light-on-surface">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md font-body text-body-lg text-light-on-surface-variant">
        Maaf, halaman yang kamu tuju tidak tersedia atau sudah dipindahkan. Mari kembali ke
        halaman utama.
      </p>
      <Link
        to={home}
        className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
      >
        <span className="material-symbols-outlined" aria-hidden="true">home</span>
        Kembali ke Beranda
      </Link>
    </main>
  );
}
