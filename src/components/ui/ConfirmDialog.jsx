import { useEffect, useId, useRef } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "./Button";

/**
 * Dialog konfirmasi non-blocking (Batal vs Konfirmasi).
 * Dapat ditutup lewat Batal, klik luar, atau Escape (kecuali sedang memproses).
 */
export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  tone = "danger",
  loading = false,
  onConfirm,
  onCancel
}) {
  const titleId = useId();
  const cancelRef = useRef(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!isOpen) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) {
        e.stopPropagation();
        onCancelRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [isOpen, loading]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-light-on-surface/55"
      onClick={() => !loading && onCancel?.()}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="w-full max-w-lg bg-white rounded-xl border border-light-outline-variant/60 shadow-2xl p-gutter-lg sm:p-gutter-xl animate-surface-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mb-gutter-md ${
            tone === "danger" ? "bg-peach-tint text-error" : "bg-amber-50 text-warning"
          }`}
        >
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <h3 id={titleId} className="font-title text-headline-md text-light-on-surface">
          {title}
        </h3>
        {message && <p className="mt-2 text-body-md text-light-on-surface-variant">{message}</p>}
        <div className="mt-gutter-lg flex flex-col-reverse sm:flex-row sm:justify-end gap-gutter-sm">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="min-h-12 px-6 rounded-full bg-white border border-light-outline-variant font-label text-label-lg text-light-on-surface hover:bg-light-surface-container hover:border-light-primary disabled:opacity-70 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
            aria-busy={loading}
          >
            {loading && <Loader2 className="hidden" aria-hidden="true" />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
