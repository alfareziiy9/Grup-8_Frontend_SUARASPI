export function Card({ children, className = "", hover = false, ...props }) {
  return (
    <div
      className={`bg-white border border-slate-200 rounded-lg ${
        hover ? "transition-colors duration-150 hover:border-emerald-700/40 hover:bg-emerald-50/20" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
