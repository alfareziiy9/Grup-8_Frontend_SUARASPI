import { useState } from "react";
import { Menu, X, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { ROLE_LABELS } from "../../utils/formatters";

export function Navbar({ currentPage, navigate }) {
  const { user, isAdmin, isAuthenticated, unreadNotifications, logout } = useAuth();
  const { profile } = useRtProfile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page, params = {}) => {
    navigate(page, params);
    setMobileOpen(false);
  };

  const navItems = [
    {
      id: "home",
      label: "Beranda",
      params: isAuthenticated ? { view: "public" } : {}
    },
    ...(!isAdmin ? [{ id: "submit", label: "Lapor" }] : []),
    { id: "track", label: "Lacak" },
    { id: "reports", label: "Aspirasi" },
    { id: "transparency", label: "Transparansi" }
  ];

  const portalName = (profile.portal_name || "SUARASPI").trim();

  return (
    <header className="sticky top-0 z-40 bg-[#0b4d36] text-white border-b border-[#083d2a] shadow-xs">
      <div className="app-container h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNav("home", isAuthenticated ? { view: "public" } : {})}
          aria-label={`${portalName} — ${profile.rt_label}`}
          className="flex items-center gap-3 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 rounded-xl shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/15 p-1.5 flex items-center justify-center shrink-0">
            <img
              src="/images/logo-suaraspi.png"
              alt={portalName}
              className="w-full h-full object-contain brightness-0 invert"
            />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-white">
              {portalName}
            </div>
            <div className="text-[11px] font-medium text-emerald-100/80">
              Suara Warga &amp; Pelayanan
            </div>
          </div>
        </button>

        {/* Desktop Center Navigation */}
        <nav className="hidden lg:flex items-center gap-1.5" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id, item.params)}
                className={`px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-[#e6f4ee] text-[#0b4d36] font-bold"
                    : "text-emerald-100/90 hover:text-white hover:bg-white/10 font-medium"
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
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                currentPage === "portal"
                  ? "bg-[#e6f4ee] text-[#0b4d36] font-bold"
                  : "text-emerald-100/90 hover:text-white hover:bg-white/10 font-medium"
              }`}
            >
              <span>Portal Warga</span>
              {unreadNotifications > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-xs font-bold inline-flex items-center justify-center">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("admin")}
              className={`px-4 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                currentPage === "admin"
                  ? "bg-[#e6f4ee] text-[#0b4d36] font-bold"
                  : "text-emerald-100/90 hover:text-white hover:bg-white/10 font-medium"
              }`}
            >
              Dashboard RT
            </button>
          )}
        </nav>

        {/* Desktop Right Action */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <div className="flex items-center gap-3 pl-3 border-l border-white/15">
              <div className="text-right leading-tight max-w-[160px]">
                <p className="text-sm font-bold text-white truncate">{user.name}</p>
                <p className="text-[11px] font-medium text-emerald-100/80">
                  {ROLE_LABELS[user.role] || user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  handleNav("home");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav("login")}
              className="text-sm font-semibold text-white bg-white/15 hover:bg-white/25 px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Masuk
            </button>
          )}
        </div>

        {/* Mobile / Tablet Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden min-h-10 px-3 rounded-xl border border-white/20 text-white hover:bg-white/10 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
          aria-expanded={mobileOpen}
          aria-label="Buka menu navigasi"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          <span>{mobileOpen ? "Tutup" : "Menu"}</span>
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/15 bg-[#083d2a] px-4 py-4 space-y-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id, item.params)}
              className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-xl text-base font-semibold cursor-pointer ${
                currentPage === item.id
                  ? "bg-[#e6f4ee] text-[#0b4d36]"
                  : "text-emerald-50 hover:bg-white/10"
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => handleNav("activities")}
            className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-xl text-base font-semibold cursor-pointer ${
              currentPage === "activities"
                ? "bg-[#e6f4ee] text-[#0b4d36]"
                : "text-emerald-50 hover:bg-white/10"
            }`}
          >
            Info &amp; Rapat RT
          </button>

          {isAuthenticated && !isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("portal")}
              className={`flex items-center justify-between w-full text-left min-h-11 px-3.5 py-2.5 rounded-xl text-base font-semibold cursor-pointer ${
                currentPage === "portal"
                  ? "bg-[#e6f4ee] text-[#0b4d36]"
                  : "text-emerald-50 hover:bg-white/10"
              }`}
            >
              <span>Portal Warga</span>
              {unreadNotifications > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav("admin")}
              className={`block w-full text-left min-h-11 px-3.5 py-2.5 rounded-xl text-base font-semibold cursor-pointer ${
                currentPage === "admin"
                  ? "bg-[#e6f4ee] text-[#0b4d36]"
                  : "text-emerald-50 hover:bg-white/10"
              }`}
            >
              Dashboard Pengurus RT
            </button>
          )}

          <div className="pt-3 mt-2 border-t border-white/15">
            {isAuthenticated ? (
              <div className="space-y-2.5">
                <div className="px-1 text-sm text-emerald-100">
                  Masuk sebagai <strong className="text-white">{user.name}</strong> (
                  {ROLE_LABELS[user.role] || user.role})
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    handleNav("home");
                  }}
                  className="w-full min-h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar dari Akun
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNav("login")}
                className="w-full min-h-11 rounded-xl bg-[#e6f4ee] text-[#0b4d36] font-bold inline-flex items-center justify-center cursor-pointer"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
