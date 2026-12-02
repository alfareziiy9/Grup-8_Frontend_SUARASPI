import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-emerald-700 text-white border border-emerald-700 hover:bg-emerald-800 hover:border-emerald-800 focus-visible:ring-emerald-700",
  secondary:
    "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 focus-visible:ring-emerald-700",
  outline:
    "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 focus-visible:ring-slate-500",
  ghost:
    "bg-transparent text-slate-700 border border-transparent hover:bg-slate-100 focus-visible:ring-slate-500",
  danger:
    "bg-rose-700 text-white border border-rose-700 hover:bg-rose-800 hover:border-rose-800 focus-visible:ring-rose-700",
  "danger-outline":
    "bg-white text-rose-700 border border-rose-300 hover:bg-rose-50 hover:border-rose-400 focus-visible:ring-rose-700"
};

const SIZE_CLASSES = {
  sm: "min-h-10 px-3.5 py-2 text-sm rounded-md gap-1.5",
  md: "min-h-11 px-4 py-2.5 text-sm sm:text-base rounded-md gap-2",
  lg: "min-h-12 px-5 py-3 text-base rounded-md gap-2"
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
