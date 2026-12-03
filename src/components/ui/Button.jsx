import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-[#0b4d36] text-white border border-[#0b4d36] hover:bg-[#083d2a] hover:border-[#083d2a] focus-visible:ring-[#0b4d36]",
  accent:
    "bg-[#e59f24] text-[#142a21] font-bold border border-[#e59f24] hover:bg-[#d18e19] hover:border-[#d18e19] focus-visible:ring-[#e59f24]",
  secondary:
    "bg-[#e7f4ed] text-[#0b4d36] border border-[#cbe3d6] hover:bg-[#d8ede2] focus-visible:ring-[#0b4d36]",
  outline:
    "bg-white text-[#0f261f] border border-[#d5e3db] hover:bg-[#f4faf7] hover:border-[#b7d0c2] focus-visible:ring-[#0b4d36]",
  ghost:
    "bg-transparent text-[#244237] border border-transparent hover:bg-[#e7f4ed] focus-visible:ring-[#0b4d36]",
  danger:
    "bg-rose-700 text-white border border-rose-700 hover:bg-rose-800 hover:border-rose-800 focus-visible:ring-rose-700",
  "danger-outline":
    "bg-white text-rose-700 border border-rose-300 hover:bg-rose-50 hover:border-rose-400 focus-visible:ring-rose-700"
};

const SIZE_CLASSES = {
  sm: "min-h-10 px-3.5 py-2 text-sm rounded-xl gap-1.5",
  md: "min-h-11 px-4 py-2.5 text-sm sm:text-base rounded-xl gap-2",
  lg: "min-h-12 px-5 py-3 text-base rounded-xl gap-2"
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
      className={`inline-flex items-center justify-center font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
