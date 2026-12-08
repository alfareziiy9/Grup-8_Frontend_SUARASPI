import { Button } from "../../components/ui/Button";

/** Kerangka halaman status (403/404/500) bergaya desain. */
export function StatusPage({ icon: Icon, code, title, message, actions }) {
  return (
    <section className="app-container py-section">
      <div className="max-w-xl mx-auto text-center bg-white border border-light-outline-variant/60 rounded-xl shadow-sm p-gutter-xl animate-surface-enter">
        <div className="w-16 h-16 mx-auto rounded-full bg-peach-tint text-accent flex items-center justify-center">
          <Icon className="w-8 h-8" aria-hidden="true" />
        </div>
        {code && <p className="mt-gutter-md font-mono text-mono-md text-light-outline">{code}</p>}
        <h1 className="mt-1 font-title text-headline-md text-light-on-surface">{title}</h1>
        <p className="mt-2 text-body-md text-light-on-surface-variant">{message}</p>
        <div className="mt-gutter-lg flex flex-col sm:flex-row gap-gutter-sm justify-center">
          {actions.map((a) => (
            <Button key={a.label} variant={a.variant || "primary"} onClick={a.onClick}>
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
