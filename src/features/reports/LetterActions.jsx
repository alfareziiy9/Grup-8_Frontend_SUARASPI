import { useState } from "react";
import { FileText, Download, Loader2, CircleAlert, Check } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { LetterSheet } from "../../components/ui/LetterSheet";
import { reportService } from "../../services/reportService";
import { useToast } from "../../context/ToastContext";

/**
 * Pratinjau + unduh PDF surat pengantar untuk laporan administrasi.
 * Tombol nonaktif (dengan alasan) sampai status "Selesai".
 */
export function LetterActions({ report }) {
  const { showToast } = useToast();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [model, setModel] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [downloadState, setDownloadState] = useState("idle"); // idle | loading | done | error

  const ready = report.status === "Selesai";

  const openPreview = async () => {
    setPreviewOpen(true);
    setLoadingPreview(true);
    setPreviewError("");
    try {
      const res = await reportService.getLetter(report.id);
      setModel(res.data);
    } catch (err) {
      setPreviewError(err.message || "Gagal memuat pratinjau surat.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const download = async () => {
    setDownloadState("loading");
    try {
      await reportService.downloadLetterPdf(report.id);
      setDownloadState("done");
      showToast("Surat berhasil diunduh.", "success");
      setTimeout(() => setDownloadState("idle"), 3000);
    } catch (err) {
      setDownloadState("error");
      showToast(err.message || "Gagal mengunduh surat.", "error");
    }
  };

  return (
    <div className="rounded-lg border border-light-outline-variant/60 bg-light-surface-container-low/40 p-gutter-md space-y-gutter-sm">
      <div className="flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface">
        <FileText className="w-5 h-5 text-light-primary" aria-hidden="true" />
        Surat Pengantar RT
      </div>
      {!ready && (
        <p className="text-label-md text-light-on-surface-variant">
          Surat dapat diunduh setelah pengajuan disetujui Ketua RT (status Selesai).
        </p>
      )}
      <div className="flex flex-wrap gap-gutter-sm">
        <Button size="sm" variant="outline" disabled={!ready} onClick={openPreview}>
          Pratinjau surat
        </Button>
        <Button size="sm" disabled={!ready || downloadState === "loading"} onClick={download}>
          {downloadState === "loading" ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : downloadState === "done" ? (
            <Check className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4" aria-hidden="true" />
          )}
          {downloadState === "loading" ? "Menyiapkan..." : downloadState === "error" ? "Coba lagi" : "Unduh PDF"}
        </Button>
      </div>

      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title="Pratinjau Surat Pengantar" size="xl">
        {loadingPreview ? (
          <Skeleton className="h-96 w-full" />
        ) : previewError ? (
          <div role="alert" className="rounded-lg bg-peach-tint border border-error/40 p-gutter-md flex items-start gap-gutter-sm">
            <CircleAlert className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 text-body-md text-on-peach-tint">{previewError}</div>
            <Button size="sm" variant="outline" onClick={openPreview}>
              Coba lagi
            </Button>
          </div>
        ) : (
          model && <LetterSheet model={model} />
        )}
      </Modal>
    </div>
  );
}
