export function Card({ children, className = "", hover = false, ...props }) {
  return (
    <div
      className={`bg-white border border-[#dceae2] rounded-2xl shadow-[0_1px_3px_rgba(11,77,54,0.05)] ${
        hover ? "transition-all duration-150 hover:border-[#9ecab3] hover:shadow-[0_4px_14px_rgba(11,77,54,0.08)]" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
