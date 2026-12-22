import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section>
      <h1 className="text-2xl leading-8 font-medium">Seite nicht gefunden</h1>
      <p className="mt-2 text-muted">Diese Adresse gibt es im Farmatlas nicht.</p>
      <Link
        to="/"
        className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink"
      >
        Zur Übersicht
      </Link>
    </section>
  );
}
