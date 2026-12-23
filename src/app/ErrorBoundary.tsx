import { Component, type ReactNode } from 'react';
import { Button } from '../ui/controls';

/** Fängt Abstürze beim Zeichnen ab, etwa wenn ohne Netz ein Programmteil fehlt. Sonst bliebe die Seite leer. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section role="alert">
        <h1 className="text-2xl leading-8 font-medium">Diese Seite ließ sich nicht anzeigen</h1>
        <p className="mt-2 text-muted">Deine Daten sind gespeichert. Lade die Seite neu oder tippe oben auf „Farmatlas“, um zur Übersicht zu kommen.</p>
        <Button variant="primary" className="mt-4" onClick={() => window.location.reload()}>
          Neu laden
        </Button>
      </section>
    );
  }
}
