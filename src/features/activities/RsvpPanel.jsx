import { useCallback, useEffect, useState } from "react";
import { Check, X, Users, CircleAlert, ChevronDown } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Skeleton } from "../../components/ui/Skeleton";
import { activityService } from "../../services/activityService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

/**
 * Konfirmasi hadir rapat + ringkasan daftar hadir.
 * Tampil hanya untuk agenda bertipe rapat (rutin/darurat).
 */
export function RsvpPanel({ activity, navigate }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");
  const [showNames, setShowNames] = useState(false);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError("");
    try {
      const res = await activityService.getRsvp(activity.id);
      setData(res.data);
    } catch (err) {
      setError(err.message || "Gagal memuat konfirmasi kehadiran.");
    } finally {
      setLoading(false);
    }
  }, [activity.id, isAuthenticated]);

  useEffect(() => {
    load();
  }, [load]);

  const choose = async (status) => {
    if (saving || data?.mine === status) return;
    setSaving(status);
    try {
      const res = await activityService.setRsvp(activity.id, status);
      setData(res.data);
      showToast(
        status === "hadir" ? "Terima kasih, kehadiran Anda tercatat." : "Pemberitahuan berhalangan hadir tercatat.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Gagal menyimpan konfirmasi.", "error");
    } finally {
      setSaving("");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-lg bg-light-surface-container-low p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
        <p className="text-body-md text-light-on-surface-variant">Masuk untuk mengonfirmasi kehadiran Anda.</p>
        <Button size="sm" onClick={() => navigate("login", { redirect: "activities", mode: "warga_login" })}>
          Masuk
        </Button>
      </div>
    );
  }

  if (loading) return <Skeleton className="h-20 w-full" />;

  if (error) {
    return (
      <div role="alert" className="rounded-lg bg-peach-tint border border-error/40 p-gutter-md flex items-start gap-gutter-sm">
        <CircleAlert className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 text-body-md text-on-peach-tint">{error}</div>
        <Button size="sm" variant="outline" onClick={load}>
          Coba lagi
        </Button>
      </div>
    );
  }

  if (!data) return null;
  const { counts, mine, is_open: isOpen, attendees } = data;

  return (
    <div className="rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low/40 p-gutter-md space-y-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface">
          <Users className="w-5 h-5 text-light-primary" aria-hidden="true" />
          <span>
            <strong className="font-mono">{counts.hadir}</strong> hadir ·{" "}
            <strong className="font-mono">{counts.berhalangan}</strong> berhalangan
          </span>
        </div>
        {!isAdmin && isOpen && (
          <div className="flex gap-gutter-sm" role="group" aria-label="Konfirmasi kehadiran">
            <Button
              size="sm"
              variant={mine === "hadir" ? "secondary" : "outline"}
              aria-pressed={mine === "hadir"}
              loading={saving === "hadir"}
              onClick={() => choose("hadir")}
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              Hadir
            </Button>
            <Button
              size="sm"
              variant={mine === "berhalangan" ? "secondary" : "outline"}
              aria-pressed={mine === "berhalangan"}
              loading={saving === "berhalangan"}
              onClick={() => choose("berhalangan")}
            >
              <X className="w-4 h-4" aria-hidden="true" />
              Berhalangan
            </Button>
          </div>
        )}
      </div>

      {!isOpen && (
        <p className="text-label-md text-light-on-surface-variant">Konfirmasi kehadiran sudah ditutup.</p>
      )}

      {attendees.length > 0 ? (
        <div>
          <button
            type="button"
            onClick={() => setShowNames((v) => !v)}
            aria-expanded={showNames}
            className="min-h-10 inline-flex items-center gap-1 font-label text-label-md text-light-primary cursor-pointer"
          >
            Daftar hadir
            <ChevronDown className={`w-4 h-4 transition-transform ${showNames ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {showNames && (
            <ul className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-x-gutter-md text-body-md text-light-on-surface">
              {attendees.map((a) => (
                <li key={`${a.name}-${a.status}`} className="py-1">
                  {a.name}
                  {isAdmin && a.status === "berhalangan" && (
                    <span className="ml-2 text-label-md text-light-on-surface-variant">(berhalangan)</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-label-md text-light-on-surface-variant">Belum ada yang mengonfirmasi hadir.</p>
      )}
    </div>
  );
}
