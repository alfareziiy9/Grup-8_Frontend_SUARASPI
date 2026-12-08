// Menghubungkan form statis layar auth (markup Stitch) ke backend nyata.
// Dipanggil StitchScreen setelah markup + script ter-inject, khusus route auth.
import {
  loginWarga,
  loginAdminStep1,
  verifyAdminPin,
  forgotPassword,
  homeForRole,
} from "../services/authService.js";

const AUTH_PATHS = new Set(["/masuk", "/masuk/ketua", "/masuk/ketua/pin", "/lupa-sandi"]);
export function isAuthPath(path) {
  return AUTH_PATHS.has(path);
}

function banner(form, msg, type = "error") {
  let el = form.querySelector("[data-spi-auth-msg]");
  if (!el) {
    el = document.createElement("div");
    el.setAttribute("data-spi-auth-msg", "1");
    el.setAttribute("role", type === "error" ? "alert" : "status");
    form.insertBefore(el, form.firstChild);
  }
  const ok = type !== "error";
  el.className =
    "mb-gutter-md rounded-md p-gutter-md font-body text-body-md " +
    (ok
      ? "border border-light-primary bg-primary-soft/40 text-on-primary-soft"
      : "border border-error bg-peach-tint text-on-peach-tint");
  el.textContent = msg;
  return el;
}

function busy(form, on) {
  const btn = form.querySelector('button[type="submit"]');
  if (!btn) return;
  btn.disabled = on;
  btn.setAttribute("aria-busy", String(on));
  btn.style.opacity = on ? "0.85" : "";
}

function onSubmitOnce(form, handler) {
  if (!form || form.dataset.spiBound === "1") return;
  form.dataset.spiBound = "1";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    handler();
  });
}

// Ubah field "email warga" menjadi Nomor WhatsApp (kontrak backend warga = phone).
function adaptWargaField(input) {
  if (!input || input.dataset.spiAdapted === "1") return;
  input.dataset.spiAdapted = "1";
  input.type = "tel";
  input.setAttribute("inputmode", "numeric");
  input.setAttribute("autocomplete", "tel");
  input.placeholder = "08xxxxxxxxxx";
  const lbl = input.id ? document.querySelector(`label[for="${input.id}"]`) : null;
  if (lbl) {
    const span = lbl.querySelector("[data-design-text-token]") || lbl;
    if (/e-?mail/i.test(span.textContent)) span.textContent = "Nomor WhatsApp";
  }
}

// Panel masuk cepat untuk menelusuri aplikasi tanpa backend (mode demo).
function injectDemoPanel(path, root, { navigate, demoLogin }) {
  if (root.querySelector("[data-spi-demo]")) return;
  const form = root.querySelector("form");
  const host = form || root.querySelector("main") || root.firstElementChild;
  if (!host) return;
  const wrap = document.createElement("div");
  wrap.setAttribute("data-spi-demo", "1");
  wrap.className =
    "mb-gutter-md rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md";
  const goWarga = path !== "/masuk/ketua/pin";
  wrap.innerHTML =
    '<p class="mb-2 font-label text-label-md text-light-on-surface-variant">Mode demo — telusuri tanpa server:</p>' +
    '<div class="flex flex-wrap gap-2">' +
    (goWarga
      ? '<button type="button" data-demo-role="warga" class="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-primary-soft px-gutter-md font-label text-label-md text-light-primary-container transition-colors hover:bg-light-primary hover:text-light-on-primary">Masuk sebagai Warga</button>'
      : "") +
    '<button type="button" data-demo-role="ketua_rt" class="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-primary-soft px-gutter-md font-label text-label-md text-light-primary-container transition-colors hover:bg-light-primary hover:text-light-on-primary">Masuk sebagai Ketua RT</button>' +
    "</div>";
  host.parentNode.insertBefore(wrap, host);
  wrap.querySelectorAll("[data-demo-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = btn.getAttribute("data-demo-role");
      demoLogin(r);
      navigate(homeForRole(r));
    });
  });
}

export function bindAuthScreen(path, root, { navigate, setUser, demoLogin, demoMode }) {
  if (!root) return;
  if (demoMode && demoLogin && (path === "/masuk" || path === "/masuk/ketua")) {
    injectDemoPanel(path, root, { navigate, demoLogin });
  }

  // --- Warga login (ada di /masuk) ---
  const wEmail = root.querySelector("#warga-login-email");
  if (wEmail) {
    adaptWargaField(wEmail);
    const form = wEmail.closest("form");
    const pw = root.querySelector("#warga-login-password");
    onSubmitOnce(form, async () => {
      try {
        busy(form, true);
        const user = await loginWarga({ phone: wEmail.value.trim(), password: pw ? pw.value : "" });
        navigate(homeForRole(user.role));
        if (setUser) setUser(user);
      } catch (err) {
        banner(form, err.message || "Gagal masuk. Periksa nomor WhatsApp & kata sandi.");
      } finally {
        busy(form, false);
      }
    });
  }

  // --- Ketua RT tahap 1 (email + password) — ada di /masuk (#ketua-email) & /masuk/ketua (#ketua-s1-email) ---
  const kEmail = root.querySelector("#ketua-s1-email") || root.querySelector("#ketua-email");
  const kPw = root.querySelector("#ketua-s1-pw") || root.querySelector("#ketua-password");
  if (kEmail && kPw && path !== "/masuk/ketua/pin") {
    const form = kEmail.closest("form");
    onSubmitOnce(form, async () => {
      try {
        busy(form, true);
        await loginAdminStep1({ email: kEmail.value.trim(), password: kPw.value });
        navigate("/masuk/ketua/pin");
      } catch (err) {
        banner(form, err.message || "Email atau kata sandi pengurus salah.");
      } finally {
        busy(form, false);
      }
    });
  }

  // --- Ketua RT tahap 2 (PIN 6 digit) — /masuk/ketua/pin ---
  if (path === "/masuk/ketua/pin") {
    const boxes = Array.from(
      root.querySelectorAll('input[inputmode="numeric"][maxlength="1"]')
    );
    if (boxes.length >= 6) {
      const pinBoxes = boxes.slice(0, 6);
      // kosongkan nilai contoh & aktifkan auto-advance
      pinBoxes.forEach((b, i) => {
        b.value = "";
        b.addEventListener("input", () => {
          if (b.value && i < 5) pinBoxes[i + 1].focus();
        });
        b.addEventListener("keydown", (e) => {
          if (e.key === "Backspace" && !b.value && i > 0) pinBoxes[i - 1].focus();
        });
      });
      const form = pinBoxes[0].closest("form");
      onSubmitOnce(form, async () => {
        const pin = pinBoxes.map((b) => b.value).join("");
        try {
          busy(form, true);
          const user = await verifyAdminPin({ pin });
          navigate(homeForRole(user.role));
          if (setUser) setUser(user);
        } catch (err) {
          banner(form, err.message || "PIN salah atau sesi kedaluwarsa.");
        } finally {
          busy(form, false);
        }
      });
    }
  }

  // --- Lupa kata sandi (/lupa-sandi) ---
  const reset = root.querySelector("#reset-email");
  if (reset) {
    const form = reset.closest("form");
    onSubmitOnce(form, async () => {
      try {
        busy(form, true);
        const res = await forgotPassword(reset.value.trim());
        if (res && res.dev_reset_link) {
          banner(form, "Tautan reset (dev): " + res.dev_reset_link, "ok");
        } else {
          navigate("/lupa-sandi/terkirim");
        }
      } catch (err) {
        banner(form, err.message || "Gagal mengirim tautan reset.");
      } finally {
        busy(form, false);
      }
    });
  }
}
