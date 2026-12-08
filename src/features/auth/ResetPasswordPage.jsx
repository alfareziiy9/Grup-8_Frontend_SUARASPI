import { useMemo, useState } from "react";
import { CircleAlert, CheckCircle2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { authService } from "../../services/authService";
import { useToast } from "../../context/ToastContext";

export function ResetPasswordPage({ navigate }) {
  const { showToast } = useToast();
  const token = useMemo(
    () => new URLSearchParams(window.location.search).get("token") || "",
    []
  );
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const tokenLooksValid = /^[a-f0-9]{64}$/.test(token);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const next = {};
    if (form.password.length < 6) next.password = "Kata sandi minimal 6 karakter.";
    if (form.confirm !== form.password) next.confirm = "Konfirmasi kata sandi tidak sama.";
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword({ token, password: form.password });
      setDone(true);
      showToast("Kata sandi berhasil diperbarui.", "success");
    } catch (err) {
      setServerError(err.message || "Gagal memperbarui kata sandi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="app-container py-gutter-xl md:py-12">
      <div className="max-w-md mx-auto">
        <Card className="p-gutter-lg sm:p-gutter-xl">
          {done ? (
            <div className="text-center space-y-gutter-md" role="status">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary-soft text-success flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <h1 className="font-title text-headline-md text-light-on-surface">Kata sandi diperbarui</h1>
              <p className="text-body-md text-light-on-surface-variant">Silakan masuk dengan kata sandi baru Anda.</p>
              <Button className="w-full" onClick={() => navigate("login", { mode: "warga_login" })}>
                Masuk
              </Button>
            </div>
          ) : !tokenLooksValid ? (
            <div className="text-center space-y-gutter-md" role="alert">
              <div className="w-16 h-16 mx-auto rounded-full bg-peach-tint text-error flex items-center justify-center">
                <CircleAlert className="w-8 h-8" aria-hidden="true" />
              </div>
              <h1 className="font-title text-headline-md text-light-on-surface">Tautan tidak valid</h1>
              <p className="text-body-md text-light-on-surface-variant">
                Tautan atur ulang tidak lengkap atau sudah kedaluwarsa. Minta tautan baru.
              </p>
              <Button className="w-full" onClick={() => navigate("forgot")}>
                Minta tautan baru
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-gutter-md">
              <h1 className="font-title text-headline-md text-light-on-surface">Buat kata sandi baru</h1>
              {serverError && (
                <div role="alert" className="rounded-xl bg-peach-tint border border-error/40 p-gutter-md flex items-start gap-gutter-sm">
                  <CircleAlert className="w-6 h-6 text-error shrink-0" aria-hidden="true" />
                  <div className="space-y-2">
                    <p className="text-body-md text-on-peach-tint">{serverError}</p>
                    <button
                      type="button"
                      onClick={() => navigate("forgot")}
                      className="font-label text-label-md text-light-primary underline cursor-pointer"
                    >
                      Minta tautan baru
                    </button>
                  </div>
                </div>
              )}
              <Input
                label="Kata sandi baru"
                name="password"
                type="password"
                autoComplete="new-password"
                showPasswordToggle
                value={form.password}
                onChange={handleChange}
                error={errors.password}
                hint="Minimal 6 karakter."
                required
              />
              <Input
                label="Ulangi kata sandi baru"
                name="confirm"
                type="password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={handleChange}
                error={errors.confirm}
                required
              />
              <Button type="submit" size="lg" className="w-full" loading={loading}>
                {loading ? "Menyimpan..." : "Simpan kata sandi"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </section>
  );
}
