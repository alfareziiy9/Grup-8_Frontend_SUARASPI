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
    <div className="space-y-2">
      {label && (
        <label htmlFor={textareaId} className="block text-sm sm:text-base font-semibold text-[#17211c]">
          {label}
          {required && <span className="text-[#be123c] ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`w-full px-4 py-3 text-base bg-white border rounded-xl text-[#17211c] placeholder:text-[#9aa79e] transition-all duration-200 focus:outline-none focus:ring-4 ${
          error
            ? "border-[#e8a2ae] focus:border-[#be123c] focus:ring-[#be123c]/15"
            : "border-[#e6e0d4] hover:border-[#d8d2c4] focus:border-brand-600 focus:ring-brand-600/15"
        } ${className}`}
        {...props}
      />
      {!error && hint && (
        <p className="text-sm text-[#5b6a62] leading-snug">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-[#be123c]">
          {error}
        </p>
      )}
    </div>
  );
}
