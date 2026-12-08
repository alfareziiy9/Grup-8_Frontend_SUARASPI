import { Loader2 } from "lucide-react";

// Timeless Modern: pill lembut, padding lega, shadow halus, press-feedback (scale 0.98).
const VARIANT_CLASSES = {
  primary:
    "bg-brand-600 text-white border border-brand-600 shadow-soft hover:bg-brand-700 hover:border-brand-700 hover:shadow-soft-md focus-visible:ring-brand-600",
  accent:
    "bg-[#e59f24] text-[#1b241f] font-bold border border-[#e59f24] shadow-soft hover:bg-[#c9821a] hover:border-[#c9821a] hover:shadow-soft-md focus-visible:ring-[#e59f24]",
  secondary:
    "bg-brand-100 text-brand-700 border border-[#bfe6d7] hover:bg-[#cdeee2] focus-visible:ring-brand-600",
  outline:
    "bg-white text-[#17211c] border border-[#e6e0d4] hover:bg-[#faf8f4] hover:border-[#cfc8b8] focus-visible:ring-brand-600",
  ghost:
    "bg-transparent text-brand-700 border border-transparent hover:bg-brand-50 focus-visible:ring-brand-600",
  danger:
    "bg-[#be123c] text-white border border-[#be123c] shadow-soft hover:bg-[#9f1239] hover:border-[#9f1239] focus-visible:ring-[#be123c]",
  "danger-outline":
    "bg-white text-[#be123c] border border-[#f3c6ce] hover:bg-[#fdeef0] hover:border-[#e8a2ae] focus-visible:ring-[#be123c]"
};

const SIZE_CLASSES = {
  sm: "min-h-11 px-4 py-2 text-sm rounded-xl gap-2",
  md: "min-h-11 px-5 py-2.5 text-sm sm:text-base rounded-xl gap-2.5",
  lg: "min-h-12 px-6 py-3 text-base rounded-2xl gap-2.5"
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`group inline-flex items-center justify-center font-semibold transition-all duration-200 motion-ease cursor-pointer active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
