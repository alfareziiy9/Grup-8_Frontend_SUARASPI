import { MapPinOff } from "lucide-react";
import { StatusPage } from "./StatusPage";

export function NotFoundPage({ navigate }) {
  return (
    <StatusPage
      icon={MapPinOff}
      code="404"
      title="Halaman tidak ditemukan"
      message="Alamat yang Anda buka tidak ada atau sudah dipindahkan."
      actions={[
        { label: "Ke Beranda", onClick: () => navigate("home") },
        { label: "Bantuan", variant: "outline", onClick: () => navigate("help") }
      ]}
    />
  );
}
