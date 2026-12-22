/**
 * Angebot direkt am Bauplan: Original-Texturen mit einem Tipp laden, damit die Blöcke
 * aussehen wie im Spiel. Erscheint nur, solange die einfache Darstellung aktiv ist.
 */
import { useState } from 'react';
import { useCatalog } from '../../data/farms';
import { Button, cx } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { installTextures } from './install';
import { usePack } from './usePack';

/** „Nicht jetzt“ gilt, bis die App neu geöffnet wird. */
let dismissed = false;

export function TexturePrompt({ dismissible = false, className }: { dismissible?: boolean; className?: string }) {
  const pack = usePack();
  const catalog = useCatalog();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState(dismissed);

  if (pack.status === 'bereit' && !busy) return null;
  if (pack.status === 'laedt' && !busy) return null;
  if (dismissible && hidden && !busy) return null;

  const load = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const result = await installTextures(
        catalog.summaries.map((s) => s.farm),
        (done, total) => setProgress({ done, total }),
      );
      if (!result.ok) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const problem = failed || pack.status === 'fehler';

  return (
    <div className={cx('rounded-xl bg-surface p-4', className)} role="region" aria-label="Aussehen der Blöcke">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-5 font-medium">{problem ? 'Texturen konnten nicht geladen werden' : 'Blöcke wie im Spiel anzeigen'}</p>
          <p className="mt-1 text-sm leading-5 text-muted">
            {problem
              ? 'Prüf deine Internetverbindung und versuch es noch einmal. Bis dahin siehst du einfache Farben.'
              : 'Lädt einmalig die Original-Texturen von Mojang auf dein Gerät. Es gilt die Minecraft-EULA.'}
          </p>
        </div>
        {dismissible && !busy && (
          <button
            type="button"
            className="-mt-3 -mr-3 grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:text-ink"
            aria-label="Nicht jetzt"
            onClick={() => {
              dismissed = true;
              setHidden(true);
            }}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <Button variant="primary" className="mt-3 w-full sm:w-auto" disabled={busy} onClick={() => void load()}>
        <Icon name="download" />
        {busy ? (progress ? `Lade ${progress.done} von ${progress.total}` : 'Lade') : problem ? 'Noch einmal versuchen' : 'Texturen laden'}
      </Button>
    </div>
  );
}
