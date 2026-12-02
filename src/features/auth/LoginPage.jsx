import { useState, useEffect } from "react";
import { ShieldCheck, UserPlus, LogIn, Lock, ArrowLeft, ArrowRight, Users } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import {
  validateWargaLogin,
  validateWargaRegister,
  validateAdminStep1,
  validateAdminPin
} from "../../utils/validators";
import { formatKelurahanAbbr } from "../../utils/formatters";

export function LoginPage({ navigate, redirectTo = "", initialMode = "" }) {
  const { loginWarga, registerWarga, loginAdminStep1, verifyAdminPin } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [roleTab, setRoleTab] = useState(initialMode === "pengurus" ? "pengurus" : "warga");
  const [wargaMode, setWargaMode] = useState(
    initialMode === "warga_register" ? "register" : "login"
  );

  const [wargaForm, setWargaForm] = useState({
    name: "",
    phone: "",
    password: ""
  });

  const [adminStep, setAdminStep] = useState(1);
  const [adminForm, setAdminForm] = useState({
    email: "",
    password: "",
    pin: ""
  });
  const [pinChallenge, setPinChallenge] = useState(null);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialMode === "pengurus") {
      setRoleTab("pengurus");
      setAdminStep(1);
      setPinChallenge(null);
    } else if (initialMode === "warga_register") {
      setRoleTab("warga");
      setWargaMode("register");
    } else if (initialMode === "warga_login") {
      setRoleTab("warga");
      setWargaMode("login");
    }
    setErrors({});
  }, [initialMode]);

  const handleWargaChange = (e) => {
    const { name, value } = e.target;
    setWargaForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleAdminChange = (e) => {
    const { name, value } = e.target;
    const cleaned = name === "pin" ? value.replace(/[^0-9]/g, "").slice(0, 6) : value;
    setAdminForm((prev) => ({ ...prev, [name]: cleaned }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleWargaSubmit = async (e) => {
    e.preventDefault();
    const validationErrors =
      wargaMode === "login"
        ? validateWargaLogin(wargaForm)
        : validateWargaRegister(wargaForm);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      let user;
      if (wargaMode === "login") {
        user = await loginWarga({
          phone: wargaForm.phone.trim(),
          password: wargaForm.password
        });
        showToast(`Selamat datang kembali, ${user.name}.`, "success");
      } else {
        user = await registerWarga({
          name: wargaForm.name.trim(),
          phone: wargaForm.phone.trim(),
          password: wargaForm.password
        });
        showToast(`Akun warga atas nama ${user.name} berhasil dibuat.`, "success");
      }

      navigate(redirectTo || "portal");
    } catch (err) {
      showToast(err.message || "Autentikasi warga gagal.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminStep1Submit = async (e) => {
    e.preventDefault();
    const validationErrors = validateAdminStep1({
      email: adminForm.email,
      password: adminForm.password
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const challenge = await loginAdminStep1({
        email: adminForm.email.trim(),
        password: adminForm.password
      });
      setPinChallenge(challenge);
      setAdminForm((prev) => ({ ...prev, pin: "" }));
      setAdminStep(2);
      setErrors({});
      showToast("Email & password terverifikasi. Masukkan PIN 6 digit Pengurus RT.", "info");
    } catch (err) {
      showToast(err.message || "Login pengurus RT gagal.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminPinSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateAdminPin({ pin: adminForm.pin });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const user = await verifyAdminPin({
        pin_token: pinChallenge?.pinToken,
        pin: adminForm.pin
      });
      showToast(`Verifikasi PIN berhasil. Selamat datang, ${user.name}.`, "success");
      navigate("admin");
    } catch (err) {
      showToast(err.message || "Verifikasi PIN gagal.", "error");
      if (err.status === 401 && /kedaluwarsa/i.test(err.message || "")) {
        setAdminStep(1);
        setPinChallenge(null);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container py-10 sm:py-12 flex justify-center">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
        {/* Identitas Logo */}
        <div className="flex flex-col items-center text-center gap-2">
          <img
            src="/images/logo-suaraspi.png"
            alt={profile.portal_name || "SUARASPI"}
            className="h-14 w-14 object-contain"
          />
          <p className="text-sm font-medium text-slate-600">
            {profile.rt_label} · {formatKelurahanAbbr(profile.kelurahan)}
          </p>
        </div>

        {/* Role Switcher: Warga vs Pengurus RT */}
        <div className="grid grid-cols-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setRoleTab("warga");
              setErrors({});
            }}
            className={`min-h-11 inline-flex items-center justify-center gap-2 pb-2.5 text-sm sm:text-base font-bold border-b-2 transition-colors cursor-pointer ${
              roleTab === "warga"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Users className="w-4 h-4" />
            Warga
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleTab("pengurus");
              setAdminStep(1);
              setPinChallenge(null);
              setErrors({});
            }}
            className={`min-h-11 inline-flex items-center justify-center gap-2 pb-2.5 text-sm sm:text-base font-bold border-b-2 transition-colors cursor-pointer ${
              roleTab === "pengurus"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Pengurus RT
          </button>
        </div>

        {roleTab === "warga" ? (
          /* ================= FLOW WARGA (NO. WA + PASSWORD) ================= */
          <div className="space-y-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold text-slate-900">
                {wargaMode === "login" ? "Masuk Akun Warga" : "Daftar Akun Warga"}
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                {wargaMode === "login"
                  ? "Gunakan Nomor WhatsApp dan password untuk melapor serta mengakses Portal Warga."
                  : "Isi Nama Lengkap, Nomor WhatsApp aktif, dan password untuk membuat akun baru."}
              </p>
            </div>

            {redirectTo === "submit" && (
              <div className="p-3.5 rounded-md border-l-4 border-l-amber-600 bg-amber-50/70 text-sm text-amber-950">
                Silakan masuk atau daftar terlebih dahulu untuk mengirim laporan atau permohonan surat.
              </div>
            )}

            <form onSubmit={handleWargaSubmit} className="space-y-4" noValidate>
              {wargaMode === "register" && (
                <Input
                  label="Nama Lengkap"
                  name="name"
                  value={wargaForm.name}
                  onChange={handleWargaChange}
                  placeholder="Nama lengkap sesuai KTP"
                  error={errors.name}
                  required
                />
              )}

              <Input
                label="Nomor WhatsApp"
                name="phone"
                type="tel"
                inputMode="numeric"
                value={wargaForm.phone}
                onChange={handleWargaChange}
                placeholder="0812xxxxxxxx"
                hint="Gunakan nomor WA aktif berawalan 08 atau +62"
                error={errors.phone}
                required
              />

              <Input
                label="Password"
                name="password"
                type="password"
                showPasswordToggle
                value={wargaForm.password}
                onChange={handleWargaChange}
                placeholder="Minimal 6 karakter"
                error={errors.password}
                required
              />

              <Button type="submit" size="lg" className="w-full" loading={loading}>
                {wargaMode === "login" ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    Masuk dengan Nomor WA
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Daftar Akun Warga
                  </>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-slate-200 text-center space-y-2">
              <p className="text-sm text-slate-600">
                {wargaMode === "login" ? "Belum punya akun warga?" : "Sudah memiliki akun warga?"}
              </p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setWargaMode((m) => (m === "login" ? "register" : "login"));
                  setErrors({});
                }}
              >
                {wargaMode === "login" ? "Daftar Akun Warga Baru" : "Kembali ke Halaman Masuk"}
              </Button>
            </div>
          </div>
        ) : (
          /* ================= FLOW PENGURUS RT (EMAIL + PASSWORD -> PIN) ================= */
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-emerald-800">
                Verifikasi Tahap {adminStep} dari 2
              </p>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {adminStep === 1 ? "Masuk Pengurus RT" : "Masukkan PIN Keamanan"}
              </h1>
              <p className="text-sm sm:text-base text-slate-600">
                {adminStep === 1
                  ? "Masukkan email resmi dan password pengurus RT untuk melanjutkan verifikasi PIN."
                  : "Email dan password terverifikasi. Masukkan 6 digit PIN keamanan untuk membuka Dashboard RT."}
              </p>
            </div>

            {adminStep === 1 ? (
              <form onSubmit={handleAdminStep1Submit} className="space-y-4" noValidate>
                <Input
                  label="Email Pengurus RT"
                  name="email"
                  type="email"
                  value={adminForm.email}
                  onChange={handleAdminChange}
                  placeholder="nama@rt.id"
                  error={errors.email}
                  required
                />

                <Input
                  label="Password"
                  name="password"
                  type="password"
                  showPasswordToggle
                  value={adminForm.password}
                  onChange={handleAdminChange}
                  placeholder="Masukkan password pengurus"
                  error={errors.password}
                  required
                />

                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  Lanjut Verifikasi PIN
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <form onSubmit={handleAdminPinSubmit} className="space-y-4" noValidate>
                {pinChallenge?.admin && (
                  <div className="p-3.5 rounded-md border-l-4 border-l-emerald-700 bg-emerald-50/60">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {pinChallenge.admin.name}
                    </div>
                    <div className="text-sm text-slate-700 truncate">
                      {pinChallenge.admin.email}
                    </div>
                  </div>
                )}

                <Input
                  label="PIN Keamanan Pengurus RT (6 Digit)"
                  name="pin"
                  type="password"
                  showPasswordToggle
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={adminForm.pin}
                  onChange={handleAdminChange}
                  placeholder="••••••"
                  className="font-mono text-lg tracking-[0.35em]"
                  hint="Masukkan 6 digit angka PIN keamanan pengurus RT"
                  error={errors.pin}
                  required
                />

                <Button type="submit" size="lg" className="w-full" loading={loading}>
                  <Lock className="w-4 h-4" />
                  Verifikasi PIN &amp; Masuk
                </Button>

                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setAdminStep(1);
                    setPinChallenge(null);
                    setAdminForm((prev) => ({ ...prev, pin: "" }));
                    setErrors({});
                  }}
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Email &amp; Password
                </Button>
              </form>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
