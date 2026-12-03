const VARIANT_STYLES = {
  success: "bg-[#dcf2e7] text-[#0e5a3e] border-transparent",
  warning: "bg-[#fef3d6] text-[#9a5b08] border-transparent",
  info: "bg-[#e0f0fe] text-[#1d5b96] border-transparent",
  danger: "bg-rose-50 text-rose-700 border-transparent",
  neutral: "bg-[#e7f4ed] text-[#0e533a] border-transparent"
};

export function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
