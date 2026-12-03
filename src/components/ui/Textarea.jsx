import { useId } from "react";

export function Textarea({
  label,
  id,
  error,
  hint,
  required = false,
  className = "",
  ...props
}) {
  const fallbackId = useId();
  const textareaId = id || props.name || fallbackId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm sm:text-base font-semibold text-slate-900">
          {label}
          {required && <span className="text-rose-600 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`w-full px-3.5 py-2.5 text-base bg-white border rounded-md text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? "border-rose-500 focus:border-rose-600 focus:ring-rose-200"
            : "border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/20"
        } ${className}`}
        {...props}
      />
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
