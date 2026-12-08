import { SearchX } from "lucide-react";

export function EmptyState({ icon: Icon = SearchX, title, message, action, className = "" }) {
  return (
    <div
      className={`flex flex-col items-center text-center gap-gutter-sm py-gutter-xl px-gutter-md rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low/40 ${className}`}
    >
      <div className="w-16 h-16 rounded-full bg-light-surface-container flex items-center justify-center text-light-outline">
        <Icon className="w-8 h-8" aria-hidden="true" />
      </div>
      <h3 className="font-title text-title-lg text-light-on-surface">{title}</h3>
      {message && <p className="text-body-md text-light-on-surface-variant max-w-md">{message}</p>}
      {action && <div className="pt-gutter-sm">{action}</div>}
    </div>
  );
}
