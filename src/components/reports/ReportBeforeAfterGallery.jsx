import { useEffect, useState } from "react";
import { Lock, X, ZoomIn } from "lucide-react";
import { reportService } from "../../services/reportService";
import { formatDateTime, formatFileSize } from "../../utils/formatters";

export function ReportBeforeAfterGallery({ reportId = null, trackingCode = null, photos = [] }) {
  const [resolvedUrls, setResolvedUrls] = useState({});
  const [failedIds, setFailedIds] = useState({});
  const [zoomPhoto, setZoomPhoto] = useState(null);

  const beforePhotos = (photos || []).filter((p) => p.phase === "before");
  const afterPhotos = (photos || []).filter((p) => p.phase === "after");

  // Selesaikan tautan foto privat sementara secara otomatis
  useEffect(() => {
    const privatePhotos = (photos || []).filter((p) => !p.url && p.id);
    if (privatePhotos.length === 0) return;

    let cancelled = false;
    const fetchAll = async () => {
      const entries = await Promise.all(
        privatePhotos.map(async (p) => {
          try {
            const res = reportId
              ? await reportService.getPhotoUrlById(reportId, p.id, false)
              : trackingCode
                ? await reportService.getPhotoUrlByCode(trackingCode, p.id, false)
                : null;
            return [p.id, res?.data?.url || null];
          } catch {
            return [p.id, null];
          }
        })
      );
      if (!cancelled) {
        const nextMap = {};
        const nextFailed = {};
        entries.forEach(([id, url]) => {
          if (url) nextMap[id] = url;
          else nextFailed[id] = true;
        });
        setResolvedUrls(nextMap);
        setFailedIds(nextFailed);
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
    };
  }, [photos, reportId, trackingCode]);

  useEffect(() => {
    if (!zoomPhoto) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setZoomPhoto(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [zoomPhoto]);

  if (beforePhotos.length === 0 && afterPhotos.length === 0) {
    return null;
  }

  const getPhotoSrc = (photo) => photo.url || resolvedUrls[photo.id] || "";
  const hasPrivatePhoto = (photos || []).some(
    (p) => p.is_private || p.storage_type === "private"
  );

  const renderPhotoCard = (photo, label) => {
    const src = getPhotoSrc(photo);
    const hasFailed = !src && Boolean(failedIds[photo.id]);
    return (
      <button
        key={photo.id}
        type="button"
        onClick={() => src && setZoomPhoto({ ...photo, src, label })}
        disabled={!src}
        className={`group relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer ${
          hasFailed ? "disabled:cursor-not-allowed" : "disabled:cursor-wait"
        }`}
      >
        {src ? (
          <img
            src={src}
            alt={photo.file_name || label}
            loading="lazy"
            className="w-full h-44 object-cover"
          />
        ) : (
          <div className="w-full h-44 flex items-center justify-center text-sm text-slate-600">
            {hasFailed ? "Gagal memuat foto" : "Memuat foto..."}
          </div>
        )}
        <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-700">
          <span className="truncate font-medium">{photo.file_name || label}</span>
          <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold shrink-0">
            <ZoomIn className="w-3.5 h-3.5" />
            Perbesar
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900">Dokumentasi Foto</h4>
        {hasPrivatePhoto && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
            <Lock className="w-3.5 h-3.5" />
            Foto Privat
          </span>
        )}
      </div>

      <div
        className={`grid grid-cols-1 ${
          beforePhotos.length > 0 && afterPhotos.length > 0 ? "md:grid-cols-2" : ""
        } gap-5`}
      >
        {beforePhotos.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900">Foto Kondisi Awal</span>
              <span className="text-slate-600">{beforePhotos.length} foto</span>
            </div>
            <div className={`grid gap-3 ${beforePhotos.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {beforePhotos.map((p) => renderPhotoCard(p, "Foto Kondisi Awal"))}
            </div>
          </div>
        )}

        {afterPhotos.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-emerald-800">Foto Hasil Perbaikan</span>
              <span className="text-slate-600">{afterPhotos.length} foto</span>
            </div>
            <div className={`grid gap-3 ${afterPhotos.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {afterPhotos.map((p) => renderPhotoCard(p, "Foto Hasil Perbaikan"))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Zoom */}
      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setZoomPhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-lg overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">{zoomPhoto.label}</div>
                <div className="text-xs sm:text-sm text-slate-600 truncate">
                  {zoomPhoto.file_name} · {formatFileSize(zoomPhoto.file_size)} ·{" "}
                  {formatDateTime(zoomPhoto.created_at)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="min-h-10 px-3 rounded-md text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950 inline-flex items-center gap-1 cursor-pointer shrink-0"
                aria-label="Tutup pratinjau foto"
              >
                <span>Tutup</span>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={zoomPhoto.src}
                alt={zoomPhoto.file_name || zoomPhoto.label}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
