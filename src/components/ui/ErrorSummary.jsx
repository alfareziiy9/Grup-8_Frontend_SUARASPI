import { CircleAlert } from "lucide-react";

/** Banner ringkasan error validasi (gaya "Ada N kolom wajib yang perlu dilengkapi"). */
export function ErrorSummary({ errors = {}, labels = {}, title }) {
  const keys = Object.keys(errors).filter((k) => errors[k]);
  if (keys.length === 0) return null;
  const names = keys.map((k) => labels[k] || k);
  return (
    <div
      role="alert"
      className="rounded-xl bg-peach-tint border border-error/40 p-gutter-lg flex items-start gap-gutter-md"
    >
      <CircleAlert className="w-7 h-7 text-error shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <span className="font-label text-label-lg text-on-peach-tint">
          {title || `Ada ${keys.length} kolom yang perlu dilengkapi`}
        </span>
        <p className="text-body-md text-on-peach-tint">Periksa: {names.join(", ")}.</p>
      </div>
    </div>
  );
}
