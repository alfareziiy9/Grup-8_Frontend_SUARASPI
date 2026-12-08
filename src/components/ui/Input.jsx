import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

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
    <div className="space-y-2">
      {label && (
        <label htmlFor={inputId} className="block text-sm sm:text-base font-semibold text-[#17211c]">
          {label}
          {required && <span className="text-[#be123c] ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          className={`w-full min-h-12 px-4 py-3 text-base bg-white border rounded-xl text-[#17211c] placeholder:text-[#9aa79e] transition-all duration-200 focus:outline-none focus:ring-4 disabled:bg-[#f3f1ea] disabled:text-[#5b6a62] ${
            canToggle ? "pr-12" : ""
          } ${
            error
              ? "border-[#e8a2ae] focus:border-[#be123c] focus:ring-[#be123c]/15"
              : "border-[#e6e0d4] hover:border-[#d8d2c4] focus:border-brand-600 focus:ring-brand-600/15"
          } ${className}`}
          {...props}
        />
        {canToggle && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-brand-700 hover:bg-brand-50 inline-flex items-center justify-center cursor-pointer"
            aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          >
            {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        )}
      </div>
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
