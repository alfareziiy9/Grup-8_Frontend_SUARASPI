import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FILE_TO_ROUTE } from "./links.generated.js";
import { bindAuthScreen, isAuthPath } from "./authBindings.js";
import { useAuth } from "./AuthContext.jsx";

/**
 * Resolusi href antar-screen Stitch (mis. "../warga-beranda/WargaBeranda.html#agenda")
 * menjadi route React. Varian "-mobile" dipetakan ke route responsif yang sama.
 */
export function resolveHref(href) {
  if (!href) return null;
  let hash = "";
  const hi = href.indexOf("#");
  if (hi !== -1) {
    hash = href.slice(hi);
    href = href.slice(0, hi);
  }
  if (!href) return { route: null, hash }; // anchor fragment murni
  const qi = href.indexOf("?");
  if (qi !== -1) href = href.slice(0, qi);
  let base = href.split("/").pop() || "";
  base = base.replace(/\.html$/i, "").toLowerCase();
  base = base.replace(/mobile$/, "");
  let route = FILE_TO_ROUTE[base];
  if (!route) {
    // fallback aman berdasarkan konteks
    if (base.startsWith("admin")) route = "/admin/ringkasan";
    else if (base.startsWith("warga")) route = "/warga/beranda";
    else route = "/";
  }
  return { route, hash };
}

/**
 * Merender satu screen design reference:
 *  - markup di-inject apa adanya (fidelity penuh terhadap desain Stitch),
 *  - script halaman + interaksi dijalankan sebagai <script> nyata (global),
 *  - navigasi window.__spiNav + klik <a>*.html + submit form diarahkan ke router.
 */
export default function StitchScreen({ path, role, html, script }) {
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { setUser, logout, demoLogin, demoMode } = useAuth();

  useEffect(() => {
    // role aktif untuk script interaksi bersama
    window.__spiRole = role;
    window.__spiNav = (target) => {
      const r = resolveHref(String(target));
      if (!r) return;
      if (r.route) navigate(r.route + (r.hash || ""));
      else if (r.hash) {
        const el = document.querySelector(r.hash);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
    };

    const root = containerRef.current;
    window.scrollTo(0, 0);

    // Jalankan tiap blok script (halaman + interaksi bersama) sebagai <script>
    // TERPISAH di scope global, agar: (a) fungsi inline onclick (setAgendaMode,
    // switchBantuanTab, dll.) tetap dikenali, dan (b) error di satu blok (mis.
    // script shell auth yang menyasar elemen tak ada di halaman ini) tidak
    // menghentikan blok interaksi bersama. try/catch menjaga konsol tetap bersih.
    const injected = [];
    const blocks = Array.isArray(script) ? script : script ? [script] : [];
    blocks.forEach((code, idx) => {
      if (!code || !code.trim()) return;
      const el = document.createElement("script");
      el.setAttribute("data-suaraspi-runtime", `${path}#${idx}`);
      el.textContent = `try{\n${code}\n}catch(e){if(window.console&&console.debug)console.debug("[SuaraSPI] blok script dilewati:",e&&e.message);}`;
      document.body.appendChild(el);
      injected.push(el);
    });

    // Intersepsi klik: logout, lalu tautan antar-screen (*.html) -> router
    const onClick = (e) => {
      const act = e.target.closest && e.target.closest("a,button");
      if (act) {
        const label = (act.textContent || "").trim().toLowerCase();
        if (act.hasAttribute("data-logout") || /keluar dari akun|^keluar$|^logout$/.test(label)) {
          e.preventDefault();
          logout();
          navigate("/");
          return;
        }
      }
      const a = e.target.closest && e.target.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href) return;
      if (href.toLowerCase().includes(".html")) {
        e.preventDefault();
        const r = resolveHref(href);
        if (r && r.route) navigate(r.route + (r.hash || ""));
      }
    };

    // Bayangan lembut pada header sticky saat halaman digulir
    const header = root.querySelector("header.sticky, header[class*='sticky']");
    const onScroll = () => {
      if (!header) return;
      if (window.scrollY > 4) header.classList.add("spi-header-scrolled");
      else header.classList.remove("spi-header-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // Cegah reload penuh saat form prototipe disubmit (backend: API CONTRACT NEEDED)
    const onSubmit = (e) => {
      e.preventDefault();
    };
    root.addEventListener("click", onClick);
    root.addEventListener("submit", onSubmit);

    // Wiring form auth ke backend nyata (login warga, Ketua RT 2-langkah, lupa sandi)
    if (isAuthPath(path)) {
      bindAuthScreen(path, root, { navigate, setUser, demoLogin, demoMode });
    }

    return () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("submit", onSubmit);
      window.removeEventListener("scroll", onScroll);
      injected.forEach((el) => el.remove());
      const toast = document.getElementById("suaraspi-toast");
      if (toast) toast.remove();
    };
  }, [path, role, html, script, navigate, setUser, logout, demoLogin, demoMode]);

  return <div ref={containerRef} dangerouslySetInnerHTML={{ __html: html }} />;
}
