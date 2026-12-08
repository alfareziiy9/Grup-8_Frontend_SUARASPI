import { useState, useEffect } from "react";
import { Menu, X, LogOut, Bell } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { ROLE_LABELS } from "../../utils/formatters";

export function Navbar({ currentPage, navigate }) {
  const { user, isAdmin, isAuthenticated, unreadNotifications, logout } = useAuth();
  const { profile } = useRtProfile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNav = (page, params = {}) => {
    navigate(page, params);
    setMobileOpen(false);
  };

  const navItems = [
    { id: "home", label: "Beranda", params: isAuthenticated ? { view: "public" } : {} },
    ...(!isAdmin ? [{ id: "submit", label: "Lapor" }] : []),
    { id: "track", label: "Lacak" },
    { id: "reports", label: "Aspirasi" },
    { id: "transparency", label: "Transparansi" }
  ];

  const portalName = (profile.portal_name || "SUARASPI").trim();

  const pillLink = (active) =>
    `relative px-4 py-2 rounded-full text-sm transition-colors cursor-pointer active:scale-[0.98] motion-ease ${
      active
        ? "text-white font-bold"
        : "text-[#3a4a43] hover:text-brand-700 hover:bg-brand-50 font-medium"
    }`;

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-4 pt-3 pb-1 pointer-events-none">
      <div
        className={`pointer-events-auto max-w-6xl mx-auto flex items-center justify-between gap-3 h-16 pl-3 pr-3 sm:pl-4 rounded-[20px] border transition-all duration-300 motion-ease ${
          scrolled
            ? "bg-white/90 backdrop-blur-xl border-[#ece7dd] shadow-soft-lg"
            : "bg-white/70 backdrop-blur-md border-white/70 shadow-soft"
        }`}
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav("home", isAuthenticated ? { view: "public" } : {})}
          aria-label={`${portalName} — ${profile.rt_label}`}
          className="flex items-center gap-2.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 rounded-xl shrink-0"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-600 p-1.5 flex items-center justify-center shrink-0 shadow-soft">
            <img
              src="/images/logo-suaraspi.png"
              alt={portalName}
              className="w-full h-full object-contain brightness-0 invert"
            />
          </div>
          <div className="leading-tight hidden sm:block">
            <div className="text-base font-extrabold tracking-tight text-[#17211c]">{portalName}</div>
            <div className="text-[11px] font-medium text-[#6f7d74]">Suara Warga &amp; Pelayanan</div>
          </div>
        </button>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button key={item.id} type="button" onClick={() => handleNav(item.id, item.params)} className={pillLink(active)}>
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-brand-600 -z-0"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}

          {isAuthenticated && !isAdmin && (
            <button type="button" onClick={() => handleNav("portal")} className={`${pillLink(currentPage === "portal")} inline-flex items-center gap-1.5`}>
              {currentPage === "portal" && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-brand-600 -z-0" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative z-10">Portal</span>
              {unreadNotifications > 0 && (
                <span className="relative z-10 min-w-5 h-5 px-1.5 rounded-full bg-[#e5484d] text-white text-xs font-bold inline-flex items-center justify-center">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button type="button" onClick={() => handleNav("admin")} className={pillLink(currentPage === "admin")}>
              {currentPage === "admin" && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-brand-600 -z-0" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative z-10">Dashboard RT</span>
            </button>
          )}
        </nav>

        {/* Desktop right */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <div className="flex items-center gap-2.5 pl-2.5 border-l border-[#e6e0d4]">
              <div className="text-right leading-tight max-w-[150px]">
                <p className="text-sm font-bold text-[#17211c] truncate">{user.name}</p>
                <p className="text-[11px] font-medium text-[#6f7d74]">{ROLE_LABELS[user.role] || user.role}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  handleNav("home");
                }}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#f3f0e9] hover:bg-[#eae5db] text-[#5b6a62] transition-colors cursor-pointer active:scale-[0.96]"
                aria-label="Keluar"
                title="Keluar dari akun"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav("login")}
              className="text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 px-5 py-2.5 rounded-full transition-colors cursor-pointer active:scale-[0.98] shadow-soft"
            >
              Masuk
            </button>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden w-11 h-11 rounded-full border border-[#e6e0d4] bg-white text-[#17211c] inline-flex items-center justify-center cursor-pointer active:scale-[0.96]"
          aria-expanded={mobileOpen}
          aria-label="Buka menu navigasi"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto lg:hidden max-w-6xl mx-auto mt-2 bg-white border border-[#ece7dd] rounded-2xl shadow-soft-lg p-3 space-y-1"
          >
            {[...navItems, { id: "activities", label: "Info & Rapat RT" }].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id, item.params)}
                className={`block w-full text-left min-h-12 px-4 py-3 rounded-xl text-base font-semibold cursor-pointer active:scale-[0.99] ${
                  currentPage === item.id ? "bg-brand-600 text-white" : "text-[#2b3a33] hover:bg-brand-50"
                }`}
              >
                {item.label}
              </button>
            ))}

            {isAuthenticated && !isAdmin && (
              <button
                type="button"
                onClick={() => handleNav("portal")}
                className={`flex items-center justify-between w-full text-left min-h-12 px-4 py-3 rounded-xl text-base font-semibold cursor-pointer ${
                  currentPage === "portal" ? "bg-brand-600 text-white" : "text-[#2b3a33] hover:bg-brand-50"
                }`}
              >
                <span className="inline-flex items-center gap-2"><Bell className="w-4 h-4" /> Portal Warga</span>
                {unreadNotifications > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#e5484d] text-white text-xs font-bold">{unreadNotifications}</span>
                )}
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav("admin")}
                className={`block w-full text-left min-h-12 px-4 py-3 rounded-xl text-base font-semibold cursor-pointer ${
                  currentPage === "admin" ? "bg-brand-600 text-white" : "text-[#2b3a33] hover:bg-brand-50"
                }`}
              >
                Dashboard Pengurus RT
              </button>
            )}

            <div className="pt-2 mt-1 border-t border-[#ece7dd]">
              {isAuthenticated ? (
                <div className="space-y-2.5 pt-1">
                  <div className="px-1 text-sm text-[#5b6a62]">
                    Masuk sebagai <strong className="text-[#17211c]">{user.name}</strong> ({ROLE_LABELS[user.role] || user.role})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      handleNav("home");
                    }}
                    className="w-full min-h-12 rounded-xl bg-[#f3f0e9] hover:bg-[#eae5db] text-[#17211c] font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                  >
                    <LogOut className="w-4 h-4" /> Keluar dari Akun
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav("login")}
                  className="w-full min-h-12 rounded-xl bg-brand-600 text-white font-bold inline-flex items-center justify-center cursor-pointer active:scale-[0.99]"
                >
                  Masuk
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
