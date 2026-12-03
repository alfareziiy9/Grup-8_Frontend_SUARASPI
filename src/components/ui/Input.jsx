import { useId, useState } from "react";

export function Input({
  label,
  id,
  error,
  hint,
  required = false,
  showPasswordToggle = false,
  type = "text",
  className = "",
  ...props
}) {
  const fallbackId = useId();
  const inputId = id || props.name || fallbackId;
  const [visible, setVisible] = useState(false);
  const canToggle = showPasswordToggle && type === "password";
  const resolvedType = canToggle && visible ? "text" : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm sm:text-base font-semibold text-slate-900">
          {label}
          {required && <span className="text-rose-600 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          className={`w-full min-h-11 px-3.5 py-2.5 text-base bg-white border rounded-md text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-100 disabled:text-slate-600 ${
            canToggle ? "pr-28" : ""
          } ${
            error
              ? "border-rose-500 focus:border-rose-600 focus:ring-rose-200"
              : "border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/20"
          } ${className}`}
          {...props}
        />
        {canToggle && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-9 px-2.5 rounded text-sm font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
          >
            {visible ? "Sembunyikan" : "Tampilkan"}
          </button>
        )}
      </div>
      {!error && hint && (
        <p className="text-xs sm:text-sm text-[#526a61] leading-snug">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
