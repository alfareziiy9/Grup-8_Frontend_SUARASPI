import { ShieldAlert } from "lucide-react";
import { StatusPage } from "./StatusPage";
import { useAuth } from "../../context/AuthContext";

export function AccessDeniedPage({ navigate }) {
  const { isAdmin } = useAuth();
  return (
    <StatusPage
      icon={ShieldAlert}
      code="403"
      title="Anda tidak memiliki izin mengakses halaman ini"
      message="Akun Anda tidak punya hak akses ke halaman tersebut."
      actions={[
        isAdmin
          ? { label: "Ke Ringkasan Ketua RT", onClick: () => navigate("admin") }
          : { label: "Ke Beranda Warga", onClick: () => navigate("portal") }
      ]}
    />
  );
}
