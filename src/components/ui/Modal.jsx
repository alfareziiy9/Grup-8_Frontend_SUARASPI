import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export function Modal({ isOpen, onClose, title, subtitle, children, size = "lg" }) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClass = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-2xl",
    xl: "max-w-4xl"
  }[size] || "max-w-2xl";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`w-full ${sizeClass} bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200 bg-white">
          <div className="min-w-0">
            <h3 id={titleId} className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">{title}</h3>
            {subtitle && <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 px-2.5 rounded-md text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-100 inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup dialog"
          >
            <span>Tutup</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
