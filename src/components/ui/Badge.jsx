const VARIANT_STYLES = {
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-900 border-amber-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  danger: "bg-rose-50 text-rose-800 border-rose-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200"
};

export function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
