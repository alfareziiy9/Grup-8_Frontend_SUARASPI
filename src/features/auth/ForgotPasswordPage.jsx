import { useState } from "react";
import { ArrowLeft, MailCheck, CircleAlert } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { authService } from "../../services/authService";
import { isValidWaPhone } from "../../utils/validators";
import { useRtProfile } from "../../context/RtProfileContext";

export function ForgotPasswordPage({ navigate }) {
  const { profile } = useRtProfile();
  const [identifier, setIdentifier] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const value = identifier.trim();
    if (!value) {
      setFieldError("Nomor WhatsApp atau email wajib diisi.");
      return;
    }
    if (!value.includes("@") && !isValidWaPhone(value)) {
      setFieldError("Format Nomor WhatsApp tidak valid (contoh: 081234567890).");
      return;
    }
    setFieldError("");
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ identifier: value });
      setResult(res);
    } catch (err) {
      setServerError(err.message || "Permintaan gagal dikirim. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="app-container py-gutter-xl md:py-12">
      <div className="max-w-md mx-auto space-y-gutter-md">
        <button
          type="button"
          onClick={() => navigate("login")}
          className="inline-flex items-center gap-gutter-xs min-h-12 px-3 -ml-3 rounded-full text-light-primary hover:bg-light-surface-container-low font-label text-label-lg cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          Kembali ke Masuk
        </button>

        <Card className="p-gutter-lg sm:p-gutter-xl">
          {result ? (
            <div className="text-center space-y-gutter-md" role="status">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary-soft text-on-primary-soft flex items-center justify-center">
                <MailCheck className="w-8 h-8" aria-hidden="true" />
              </div>
              <h1 className="font-title text-headline-md text-light-on-surface">Permintaan diterima</h1>
              <p className="text-body-md text-light-on-surface-variant">{result.message}</p>
              {profile.contact_phone && (
                <p className="text-body-md text-light-on-surface-variant">
                  Kontak Pengurus RT: <strong>{profile.contact_phone}</strong>
                </p>
              )}
              {result.dev_reset_link && (
                <a
                  href={result.dev_reset_link}
                  className="block break-all rounded-lg bg-light-surface-container-low p-gutter-md font-mono text-mono-md text-light-primary underline"
                >
                  Tautan uji (hanya mode pengembangan)
                </a>
              )}
              <Button className="w-full" onClick={() => navigate("login")}>
                Kembali ke Masuk
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-gutter-md">
              <div className="space-y-1">
                <h1 className="font-title text-headline-md text-light-on-surface">Lupa kata sandi?</h1>
                <p className="text-body-md text-light-on-surface-variant">
                  Masukkan Nomor WhatsApp akun warga Anda. Kami siapkan tautan untuk membuat kata sandi baru.
                </p>
              </div>

              {serverError && (
                <div role="alert" className="rounded-xl bg-peach-tint border border-error/40 p-gutter-md flex items-start gap-gutter-sm">
                  <CircleAlert className="w-6 h-6 text-error shrink-0" aria-hidden="true" />
                  <p className="text-body-md text-on-peach-tint">{serverError}</p>
                </div>
              )}

              <Input
                label="Nomor WhatsApp"
                name="identifier"
                type="tel"
                inputMode="tel"
                autoComplete="username"
                placeholder="081234567890"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldError) setFieldError("");
                }}
                error={fieldError}
                required
              />
              <Button type="submit" size="lg" className="w-full" loading={loading}>
                {loading ? "Mengirim..." : "Kirim tautan atur ulang"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </section>
  );
}
