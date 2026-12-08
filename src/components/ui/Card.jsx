export function Card({ children, className = "", hover = false, ...props }) {
  return (
    <div
      className={`bg-white border border-[#ece7dd] rounded-2xl shadow-soft ${
        hover
          ? "lift-on-hover motion-ease hover:border-[#cfe9df] hover:shadow-soft-md"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
