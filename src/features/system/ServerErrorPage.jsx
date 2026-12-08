import { ServerCrash } from "lucide-react";
import { StatusPage } from "./StatusPage";

export function ServerErrorPage({ onRetry, onHome }) {
  return (
    <StatusPage
      icon={ServerCrash}
      code="500"
      title="Terjadi kesalahan pada aplikasi"
      message="Kami gagal menampilkan halaman ini. Coba muat ulang, atau kembali ke beranda."
      actions={[
        { label: "Coba lagi", onClick: onRetry },
        { label: "Ke Beranda", variant: "outline", onClick: onHome }
      ]}
    />
  );
}
