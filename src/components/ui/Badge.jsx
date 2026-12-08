// Pill status dengan background soft semantik (kontras AA).
const VARIANT_STYLES = {
  success: "bg-[#e8f5ec] text-[#116632] ring-1 ring-[#bfe3cb]",
  warning: "bg-[#fdf3df] text-[#8a4a08] ring-1 ring-[#f0d59a]",
  info: "bg-[#e6f1fb] text-[#175a96] ring-1 ring-[#b9d7f1]",
  danger: "bg-[#fdeef0] text-[#9f1239] ring-1 ring-[#f3c6ce]",
  neutral: "bg-[#d9f1e9] text-[#0b6553] ring-1 ring-[#b7e4d5]"
};

export function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
