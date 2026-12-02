import { Mail, MapPin, Phone, MessageCircle, Calendar } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { buildFooterCopyright, formatKelurahanAbbr } from "../../utils/formatters";

export function Footer({ navigate }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const { profile } = useRtProfile();
  const cleanPhoneHref = profile.contact_phone
    ? `tel:${String(profile.contact_phone).replace(/[^+\d]/g, "")}`
    : "";

  return (
    <footer className="bg-emerald-950 text-slate-200 border-t border-emerald-900 mt-auto">
      <div className="app-container py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Identitas Portal & Logo Pojok Kiri */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/images/logo-suaraspi.png"
                alt={profile.portal_name || "SUARASPI"}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              {profile.portal_name && profile.portal_name.trim().toUpperCase() !== "SUARASPI" ? (
                <>
                  <span className="block text-base font-extrabold tracking-tight text-slate-100">
                    {profile.portal_name}
                  </span>
                  <span className="block text-sm text-emerald-300 font-semibold mt-0.5">
                    {profile.rt_label} · {formatKelurahanAbbr(profile.kelurahan)}
                  </span>
                </>
              ) : (
                <>
                  <span className="block text-base font-extrabold tracking-tight text-slate-100">
                    {profile.rt_label}
                  </span>
                  <span className="block text-sm text-emerald-300 font-semibold mt-0.5">
                    {formatKelurahanAbbr(profile.kelurahan)}, {profile.kota}
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
            Layanan resmi aspirasi warga, informasi rapat RT, dan administrasi keluarga{" "}
            {profile.rt_label} {profile.kelurahan}.
          </p>

          {profile.meeting_schedule_note && (
            <p className="text-sm text-slate-300 flex items-start gap-2.5 pt-1 leading-relaxed">
              <Calendar className="w-4 h-4 text-emerald-300 shrink-0 mt-1" />
              <span>{profile.meeting_schedule_note}</span>
            </p>
          )}
        </div>

        {/* Kolom 1: Menu Layanan */}
        <div className="lg:col-span-3">
          <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-4">
            Menu Layanan
          </h4>
          <ul className="space-y-2.5 text-sm sm:text-base text-slate-300">
            {isAuthenticated ? (
              <>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate(isAdmin ? "admin" : "portal")}
                    className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    {isAdmin ? "Dashboard Pengurus RT" : "Portal Warga"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("home", { view: "public" })}
                    className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    Ringkasan Publik
                  </button>
                </li>
              </>
            ) : (
              <li>
                <button
                  type="button"
                  onClick={() => navigate("home")}
                  className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Beranda
                </button>
              </li>
            )}
            {!isAdmin && (
              <li>
                <button
                  type="button"
                  onClick={() => navigate("submit")}
                  className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Kirim Laporan / Surat
                </button>
              </li>
            )}
            <li>
              <button
                type="button"
                onClick={() => navigate("reports")}
                className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Laporan Publik
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate("activities")}
                className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Info &amp; Rapat RT
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate("track")}
                className="text-left hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                Lacak Kode Tiket
              </button>
            </li>
          </ul>
        </div>

        {/* Kolom 2: Kontak Sekretariat RT */}
        <div className="lg:col-span-4">
          <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wider mb-4">
            Kontak Sekretariat {profile.rt_label}
          </h4>
          <ul className="space-y-3 text-sm sm:text-base text-slate-300">
            <li className="font-semibold text-slate-100">
              Ketua RT: {profile.ketua_rt_name}
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-emerald-300 shrink-0 mt-1" />
              <span>{profile.sekretariat_address}</span>
            </li>
            {profile.contact_phone && (
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-300 shrink-0" />
                <a
                  href={cleanPhoneHref}
                  className="hover:text-white hover:underline underline-offset-4"
                >
                  WA / Telepon: {profile.contact_phone}
                </a>
              </li>
            )}
            {profile.contact_email && (
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-emerald-300 shrink-0" />
                <a
                  href={`mailto:${profile.contact_email}`}
                  className="hover:text-white hover:underline underline-offset-4 break-all"
                >
                  {profile.contact_email}
                </a>
              </li>
            )}
            {profile.whatsapp_group_name && (
              <li className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Grup Info: {profile.whatsapp_group_name}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-emerald-900 py-5">
        <div className="app-container text-sm text-slate-300">
          <p>{buildFooterCopyright(profile)}</p>
        </div>
      </div>
    </footer>
  );
}
