import { useState } from "react";
import { Menu, X, LogOut, LogIn, Plus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { ROLE_LABELS, formatKelurahanAbbr } from "../../utils/formatters";
import { Button } from "../ui/Button";

const BASE_NAV_ITEMS = [
  { id: "home", label: "Beranda" },
  { id: "reports", label: "Laporan Publik" },
  { id: "activities", label: "Info & Rapat RT" },
  { id: "track", label: "Lacak Tiket" }
];

export function Navbar({ currentPage, navigate }) {
  const { user, isAdmin, isAuthenticated, unreadNotifications, logout } = useAuth();
  const { profile } = useRtProfile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page, params) => {
    navigate(page, params);
    setMobileOpen(false);
  };

  // Menu navigasi menyesuaikan status login & peran tanpa duplikasi tombol:
  // - Tamu: Beranda, Laporan Publik, Info & Rapat RT, Lacak Tiket + [Buat Laporan] [Masuk]
  // - Warga login: Laporan Publik, Info & Rapat RT, Lacak Tiket, Portal Warga + [Buat Laporan] [Nama & Keluar]
  // - Pengurus RT: Laporan Publik, Info & Rapat RT, Lacak Tiket, Dashboard RT + [Nama & Keluar]
  const visibleNavItems = BASE_NAV_ITEMS.filter((item) => {
    if (isAuthenticated && item.id === "home") return false;
    return true;
  });

  const brandTarget = !isAuthenticated ? "home" : isAdmin ? "admin" : "portal";

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="app-container h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Brand Logo & Wilayah */}
        <button
          type="button"
          onClick={() => handleNav(brandTarget)}
          aria-label={`${profile.portal_name || "SUARASPI"} — ${profile.rt_label}`}
          className="flex items-center gap-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md shrink-0"
        >
          <img
            src="/images/logo-suaraspi.png"
            alt={profile.portal_name || "SUARASPI"}
            className="h-11 w-11 sm:h-12 sm:w-12 object-contain shrink-0"
          />
          <div className="pl-2.5 border-l border-slate-200 leading-tight">
            {profile.portal_name && profile.portal_name.trim().toUpperCase() !== "SUARASPI" ? (
              <>
                <div className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
                  {profile.portal_name}
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-600">
                  {profile.rt_label} · {formatKelurahanAbbr(profile.kelurahan)}
                </div>
              </>
            ) : (
              <>
                <div className="text-sm font-extrabold tracking-tight text-slate-900">
                  {profile.rt_label}
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-600">
                  {formatKelurahanAbbr(profile.kelurahan)}
                </div>
              </>
            )}
          </div>
        </button>

        {/* Desktop Navigation (aktif mulai lg / 1024px) */}
        <nav className="hidden lg:flex items-center h-full gap-1" aria-label="Navigasi utama">
          {visibleNavItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`h-full inline-flex items-center px-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-emerald-700 text-emerald-800"
                    : "border-transparent text-slate-700 hover:text-slate-950 hover:border-slate-300"
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {isAuthenticated && !isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("portal")}
              className={`h-full inline-flex items-center gap-1.5 px-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                currentPage === "portal"
                  ? "border-emerald-700 text-emerald-800"
                  : "border-transparent text-slate-700 hover:text-slate-950 hover:border-slate-300"
              }`}
            >
              <span>Portal Warga</span>
              {unreadNotifications > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("admin")}
              className={`h-full inline-flex items-center px-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                currentPage === "admin"
                  ? "border-emerald-700 text-emerald-800"
                  : "border-transparent text-slate-700 hover:text-slate-950 hover:border-slate-300"
              }`}
            >
              Dashboard RT
            </button>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {!isAdmin && (
            <Button
              variant={isAuthenticated ? "primary" : "secondary"}
              size="sm"
              onClick={() => handleNav("submit")}
            >
              <Plus className="w-4 h-4" />
              Buat Laporan
            </Button>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="text-right leading-tight max-w-[155px]">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs font-semibold text-emerald-800">
                  {ROLE_LABELS[user.role] || user.role}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout();
                  handleNav("home");
                }}
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </Button>
            </div>
          ) : (
            <Button size="sm" onClick={() => handleNav("login")}>
              <LogIn className="w-4 h-4" />
              Masuk
            </Button>
          )}
        </div>

        {/* Mobile / Tablet Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden min-h-11 px-3 rounded-md border border-slate-300 text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
          aria-expanded={mobileOpen}
          aria-label="Buka menu navigasi"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          <span>{mobileOpen ? "Tutup" : "Menu"}</span>
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5">
          {visibleNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-md text-base font-semibold cursor-pointer ${
                currentPage === item.id
                  ? "bg-emerald-50 text-emerald-800 border-l-4 border-emerald-700"
                  : "text-slate-800 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}

          {!isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("submit")}
              className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-md text-base font-semibold cursor-pointer ${
                currentPage === "submit"
                  ? "bg-emerald-50 text-emerald-800 border-l-4 border-emerald-700"
                  : "text-slate-800 hover:bg-slate-50"
              }`}
            >
              Buat Laporan / Ajukan Surat
            </button>
          )}

          {isAuthenticated && !isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("portal")}
              className={`flex items-center justify-between w-full text-left min-h-11 px-3.5 py-2.5 rounded-md text-base font-semibold cursor-pointer ${
                currentPage === "portal"
                  ? "bg-emerald-50 text-emerald-800 border-l-4 border-emerald-700"
                  : "text-slate-800 hover:bg-slate-50"
              }`}
            >
              <span>Portal Warga (KK &amp; Laporan Saya)</span>
              {unreadNotifications > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-700 text-white text-xs font-bold">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("admin")}
              className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-md text-base font-semibold cursor-pointer ${
                currentPage === "admin"
                  ? "bg-emerald-50 text-emerald-800 border-l-4 border-emerald-700"
                  : "text-slate-800 hover:bg-slate-50"
              }`}
            >
              Dashboard Pengurus RT
            </button>
          )}

          <div className="pt-3 mt-2 border-t border-slate-200">
            {isAuthenticated ? (
              <div className="space-y-2.5">
                <div className="px-1 text-sm text-slate-700">
                  Masuk sebagai <strong className="text-slate-900">{user.name}</strong> (
                  {ROLE_LABELS[user.role] || user.role})
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    logout();
                    handleNav("home");
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  Keluar dari Akun
                </Button>
              </div>
            ) : (
              <Button className="w-full" onClick={() => handleNav("login")}>
                <LogIn className="w-4 h-4" />
                Masuk / Daftar Warga
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
