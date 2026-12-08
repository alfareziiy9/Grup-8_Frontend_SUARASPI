import { Mail, Phone, Smartphone } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { buildFooterCopyright } from "../../utils/formatters";

export function Footer({ navigate }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const { profile } = useRtProfile();
  const portalName = (profile.portal_name || "SUARASPI").trim();
  const cleanPhoneHref = profile.contact_phone
    ? `tel:${String(profile.contact_phone).replace(/[^+\d]/g, "")}`
    : "";

  const areaLine = [profile.rt_label, profile.kelurahan, profile.kecamatan, profile.kota]
    .filter(Boolean)
    .join(", ");

  return (
    <footer className="bg-[#d9f1e9] border-t border-[#daf0e8] text-[#173329] mt-auto">
      <div className="app-container py-10 flex flex-col md:flex-row md:justify-between md:items-start gap-8">
        {/* Kiri: Identitas Portal */}
        <div className="max-w-md space-y-3">
          <div className="text-lg font-extrabold tracking-tight text-[#0e7d66]">
            {portalName}
          </div>
          <p className="text-sm text-[#436055] leading-relaxed">
            {`Portal pelaporan warga, aspirasi lingkungan, dan pelayanan administrasi pengurus ${areaLine}.`}
          </p>
          <div className="pt-1">
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#d3ebde] text-[#0e7d66] text-xs font-bold">
              RT Guyub, Tanggap &amp; Terbuka
            </span>
          </div>
        </div>

        {/* Kanan: Kontak & Hotline */}
        <div className="md:min-w-[260px] space-y-3">
          <h4 className="text-sm font-extrabold text-[#0e7d66]">Kontak &amp; Hotline</h4>
          <ul className="space-y-2.5 text-sm text-[#2d4a3f]">
            {profile.contact_phone && (
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#0e7d66] shrink-0" />
                <a href={cleanPhoneHref} className="hover:underline underline-offset-4">
                  {profile.contact_phone}
                </a>
              </li>
            )}
            <li className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-[#0e7d66] shrink-0" />
              <span>{profile.whatsapp_group_name || `WhatsApp Pengurus ${profile.rt_label}`}</span>
            </li>
            {profile.contact_email && (
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0e7d66] shrink-0" />
                <a
                  href={`mailto:${profile.contact_email}`}
                  className="hover:underline underline-offset-4 break-all"
                >
                  {profile.contact_email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Bottom Copyright & Links */}
      <div className="border-t border-[#daf0e8]">
        <div className="app-container py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5b6a62]">
          <p>{buildFooterCopyright(profile)}</p>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <button
              type="button"
              onClick={() => navigate("activities")}
              className="hover:text-[#0e7d66] hover:underline underline-offset-4 cursor-pointer"
            >
              Info &amp; Rapat RT
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated && isAdmin ? "admin" : "portal")}
              className="hover:text-[#0e7d66] hover:underline underline-offset-4 cursor-pointer"
            >
              {isAuthenticated && isAdmin ? "Dashboard RT" : "Portal Warga"}
            </button>
            <button
              type="button"
              onClick={() => navigate("transparency")}
              className="hover:text-[#0e7d66] hover:underline underline-offset-4 cursor-pointer"
            >
              Transparansi
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
