import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, CircleAlert } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { EmptyState } from "../../components/ui/EmptyState";
import { activityService } from "../../services/activityService";
import { useToast } from "../../context/ToastContext";

/** Daftar hadir rapat untuk Pengurus RT + unduh berita acara (.docx). */
export function AttendanceModal({ activity, onClose }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    if (!activity) return;
    setLoading(true);
    setError("");
    try {
      const res = await activityService.getRsvp(activity.id);
      setData(res.data);
    } catch (err) {
      setError(err.message || "Gagal memuat daftar hadir.");
    } finally {
      setLoading(false);
    }
  }, [activity]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await activityService.downloadAttendance(activity.id);
      showToast("Berita acara (.docx) berhasil diunduh.", "success");
    } catch (err) {
      showToast(err.message || "Gagal mengunduh berita acara.", "error");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(activity)}
      onClose={onClose}
      title="Daftar Hadir Rapat"
      subtitle={activity?.title}
      size="md"
    >
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : error ? (
        <div role="alert" className="rounded-lg bg-peach-tint border border-error/40 p-gutter-md flex items-start gap-gutter-sm">
          <CircleAlert className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 text-body-md text-on-peach-tint">{error}</div>
          <Button size="sm" variant="outline" onClick={load}>
            Coba lagi
          </Button>
        </div>
      ) : data ? (
        <div className="space-y-gutter-md">
          <div className="flex flex-wrap gap-gutter-sm">
            <Badge variant="success">
              <span className="font-mono">{data.counts.hadir}</span> hadir
            </Badge>
            <Badge variant="warning">
              <span className="font-mono">{data.counts.berhalangan}</span> berhalangan
            </Badge>
          </div>

          {data.attendees.length === 0 ? (
            <EmptyState title="Belum ada konfirmasi" message="Warga yang menekan Hadir atau Berhalangan akan tampil di sini." />
          ) : (
            <ul className="divide-y divide-light-outline-variant/60 border border-light-outline-variant/60 rounded-lg">
              {data.attendees.map((a) => (
                <li key={`${a.name}-${a.status}`} className="flex items-center justify-between gap-gutter-sm px-gutter-md py-3 text-body-md">
                  <span>{a.name}</span>
                  <Badge variant={a.status === "hadir" ? "success" : "warning"}>
                    {a.status === "hadir" ? "Hadir" : "Berhalangan"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-end">
            <Button onClick={handleDownload} disabled={downloading}>
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              {downloading ? "Menyiapkan..." : "Unduh Berita Acara (.docx)"}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
