import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: "bg-white text-slate-900 border-slate-200 border-l-4 border-l-emerald-700",
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
  },
  error: {
    container: "bg-white text-slate-900 border-slate-200 border-l-4 border-l-rose-700",
    icon: <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
  },
  info: {
    container: "bg-white text-slate-900 border-slate-200 border-l-4 border-l-slate-700",
    icon: <Info className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
  }
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((message, type = "info", durationMs = 4500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (durationMs > 0) {
      setTimeout(() => removeToast(id), durationMs);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-lg border shadow-sm transition-colors ${style.container}`}
            >
              {style.icon}
              <p className="text-sm sm:text-base font-medium leading-snug flex-1 text-slate-900">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="min-h-8 min-w-8 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Tutup pemberitahuan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast harus digunakan di dalam ToastProvider.");
  }
  return context;
};
