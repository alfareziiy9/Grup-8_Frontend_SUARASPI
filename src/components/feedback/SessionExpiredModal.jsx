import { useEffect } from "react";
import { Clock } from "lucide-react";
import { Button } from "../ui/Button";

/**
 * Modal 401 (blocking): tanpa tombol X, tidak bisa ditutup lewat klik luar atau Escape.
 * Satu-satunya jalan keluar: "Masuk Kembali".
 */
export function SessionExpiredModal({ isOpen, onLoginAgain }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const block = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", block, true);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", block, true);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-light-on-surface/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      data-blocking="true"
    >
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl border border-light-outline-variant/60 p-gutter-xl text-center animate-surface-enter">
        <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 text-warning flex items-center justify-center">
          <Clock className="w-8 h-8" aria-hidden="true" />
        </div>
        <h2 id="session-expired-title" className="mt-gutter-md font-title text-headline-md text-light-on-surface">
          Sesi Anda Telah Berakhir
        </h2>
        <p className="mt-2 text-body-md text-light-on-surface-variant">
          Demi keamanan, silakan masuk kembali. Anda akan dikembalikan ke halaman ini setelah masuk.
        </p>
        <Button size="lg" className="w-full mt-gutter-lg" onClick={onLoginAgain} autoFocus>
          Masuk Kembali
        </Button>
      </div>
    </div>
  );
}
