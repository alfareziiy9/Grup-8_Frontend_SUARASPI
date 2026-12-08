/** Lembar surat pengantar bergaya kertas. Menerima model yang sama dengan endpoint /reports/:id/letter. */
export function LetterSheet({ model, draft = false }) {
  return (
    <article
      className="relative bg-white border border-light-outline-variant rounded-md shadow-sm px-gutter-lg py-gutter-xl sm:px-12 font-body text-body-md text-light-on-surface"
      aria-label="Pratinjau surat pengantar"
    >
      {draft && (
        <span className="absolute top-3 right-3 rounded-full bg-amber-50 text-warning px-3 py-1 font-label text-label-md">
          Draf — belum disetujui
        </span>
      )}
      <header className="text-center border-b-2 border-light-on-surface pb-gutter-sm">
        <p className="font-title text-title-lg uppercase">{model.issuer}</p>
        {model.area && <p className="text-label-md text-light-on-surface-variant">{model.area}</p>}
      </header>

      <div className="text-center mt-gutter-md">
        <h3 className="font-title text-headline-md underline underline-offset-4">{model.title}</h3>
        <p className="font-mono text-mono-md text-light-on-surface-variant mt-1">{model.number}</p>
      </div>

      <p className="mt-gutter-md">{model.opening}</p>
      <dl className="mt-gutter-sm grid grid-cols-[110px_1fr] gap-y-1">
        {model.fields.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-semibold">{k}</dt>
            <dd>: {v}</dd>
          </div>
        ))}
      </dl>
      {model.body && <p className="mt-gutter-md whitespace-pre-line">{model.body}</p>}
      <p className="mt-gutter-md">{model.closing}</p>

      <div className="mt-gutter-xl ml-auto w-fit min-w-48 text-center">
        <p>{model.place_date}</p>
        <p>{model.signer_role}</p>
        <p className="mt-16 font-semibold underline">{model.signer_name || "........................"}</p>
      </div>
    </article>
  );
}
