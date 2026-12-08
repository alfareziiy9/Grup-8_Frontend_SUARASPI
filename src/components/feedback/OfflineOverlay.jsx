import { WifiOff } from "lucide-react";
import { Button } from "../ui/Button";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";

/** Layar "Koneksi terputus". Halaman di bawahnya tetap ter-mount sehingga isian form tidak hilang. */
export function OfflineOverlay() {
  const online = useOnlineStatus();
  if (online) return null;
  return (
    <div
      role="alert"
      className="fixed inset-0 z-[90] bg-light-surface flex items-center justify-center p-4"
    >
      <div className="max-w-md text-center space-y-gutter-md">
        <div className="w-20 h-20 mx-auto rounded-full bg-light-surface-container flex items-center justify-center text-light-outline">
          <WifiOff className="w-10 h-10" aria-hidden="true" />
        </div>
        <h1 className="font-title text-headline-md text-light-on-surface">Koneksi terputus</h1>
        <p className="text-body-md text-light-on-surface-variant">
          Periksa internet Anda. Halaman akan lanjut otomatis begitu tersambung kembali.
        </p>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Muat ulang
        </Button>
      </div>
    </div>
  );
}
