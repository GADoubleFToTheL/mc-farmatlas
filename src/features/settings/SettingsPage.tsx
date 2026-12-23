import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  exportBackup,
  importBackup,
  updateSettings,
  useAllFarmStates,
  useLocalFarms,
  usePersistent,
  useSettings,
} from '../../db/store';
import { EDITIONS, type Edition } from '../../lib/schema';
import { isEmptyFarmState, parseBackup, type Backup } from '../../lib/userdata';
import { isValidVersion } from '../../lib/version';
import { EDITION_LABELS } from '../../lib/catalog';
import { useCatalog } from '../../data/farms';
import { PACK_VERSION } from '../../lib/textures/pack';
import { isPackInstalled, removePack } from '../textures/textureStore';
import { installTextures } from '../textures/install';
import { resetPack } from '../textures/usePack';
import { Button, Section, Segmented } from '../../ui/controls';
import { Icon } from '../../ui/Icon';

function VersionField({ edition }: { edition: Edition }) {
  const settings = useSettings();
  const [value, setValue] = useState(settings.versions[edition]);
  // Ein eingespieltes Backup ändert die Version von außen.
  useEffect(() => setValue(settings.versions[edition]), [settings.versions, edition]);
  const valid = isValidVersion(value);
  return (
    <label className="block">
      <span className="text-sm text-muted">Version {EDITION_LABELS[edition]}</span>
      <input
        value={value}
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={!valid}
        onChange={(e) => {
          // Deutsche Zifferntastaturen haben auf dem Handy oft nur ein Komma.
          const next = e.target.value.replaceAll(',', '.');
          setValue(next);
          if (isValidVersion(next)) updateSettings({ versions: { ...settings.versions, [edition]: next.trim() } });
        }}
        className="mt-1 h-11 w-full rounded-lg bg-surface px-3 aria-invalid:outline-2 aria-invalid:outline-danger"
      />
      {!valid && <span className="mt-1 block text-sm text-danger">Bitte eine Version wie 26.62 oder 1.21.11 eingeben.</span>}
    </label>
  );
}

/** Original-Texturen: auf Wunsch von Mojangs Repository auf dieses Gerät laden. */
function TextureCard() {
  const settings = useSettings();
  const catalog = useCatalog();
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void isPackInstalled().then(setInstalled);
  }, []);

  const install = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await installTextures(
        catalog.summaries.map((s) => s.farm),
        (done, total) => setProgress({ done, total }),
      );
      if (!result.ok) {
        const what = result.total ? `Erst ${result.found} von ${result.total} Texturen sind geladen.` : 'Das Texturpaket war nicht erreichbar.';
        setMessage({ tone: 'error', text: `${what} Bitte prüfe deine Internetverbindung und versuche es noch einmal.` });
        return;
      }
      setInstalled(true);
      setMessage({
        tone: 'ok',
        text: `${result.found} Texturen für deine Baupläne geladen. Sie funktionieren jetzt auch ohne Internet. Texturen für später importierte Farmen lädt die App beim ersten Öffnen nach.`,
      });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const remove = async () => {
    setBusy(true);
    updateSettings({ textures: 'aus' });
    resetPack();
    await removePack();
    setInstalled(false);
    setBusy(false);
    setMessage({ tone: 'ok', text: 'Die Texturen wurden von diesem Gerät gelöscht.' });
  };

  const active = settings.textures === 'original';

  return (
    <Section title="Aussehen der Blöcke">
      <Segmented
        label="Aussehen der Blöcke"
        className="mb-3 w-full"
        value={active ? 'original' : 'aus'}
        onChange={(value) => {
          if (value === 'aus') updateSettings({ textures: 'aus' });
          else if (installed) updateSettings({ textures: 'original' });
          else void install();
        }}
        options={[
          { value: 'aus', label: 'Einfach (Farben)' },
          { value: 'original', label: 'Wie im Spiel' },
        ]}
      />
      <p className="text-sm leading-5 text-muted">
        „Wie im Spiel“ zeigt Blöcke mit den Original-Texturen – in der Ebenenansicht, der Legende und in 3D. Die Texturen gehören
        Mojang und liegen deshalb nicht in dieser App. Sie werden einmalig aus Mojangs offiziellem Beispielpaket für Bedrock (
        {PACK_VERSION.replace('v1.', '')}) auf dein Gerät geladen und nur dort gespeichert. Es gelten die Bedingungen der
        Minecraft-EULA.
      </p>
      <p className="mt-2 text-sm leading-5 text-muted">
        Volle Blöcke und die wichtigen Redstone-Bauteile sind originalgetreu. Seltene Sonderformen werden vereinfacht dargestellt,
        Blöcke ohne passende Textur als farbiger Würfel.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {!installed && (
          <Button variant="primary" disabled={busy || installed === null} onClick={() => void install()}>
            <Icon name="download" />
            {busy ? 'Lade' : 'Texturen laden'}
          </Button>
        )}
        {installed && (
          <>
            <Button disabled={busy} onClick={() => void install()}>
              <Icon name="download" />
              {busy ? 'Lade' : 'Für alle Baupläne nachladen'}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => void remove()}>
              Texturen löschen
            </Button>
          </>
        )}
      </div>
      {progress && (
        <div className="mt-3" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done} aria-label="Texturen werden geladen">
          <div className="h-2 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted">
            {progress.done} von {progress.total}
          </p>
        </div>
      )}
      {message && (
        <p role="status" className={`mt-3 text-sm ${message.tone === 'ok' ? 'text-accent' : 'text-danger'}`}>
          {message.text}
        </p>
      )}
    </Section>
  );
}

export function SettingsPage() {
  const settings = useSettings();
  const persistent = usePersistent();
  const farmStates = useAllFarmStates();
  const localFarms = useLocalFarms();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  // Importe zählen mit, sie stecken auch im Backup.
  const entries = new Set([
    ...[...farmStates.values()].filter((s) => !isEmptyFarmState(s)).map((s) => s.farmId),
    ...[...localFarms.values()].map((r) => r.attachedTo ?? r.farm.id),
  ]).size;

  const download = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmatlas-backup-${backup.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({
      tone: 'ok',
      text: `Backup mit ${backup.farmStates.length} Farm-Einträgen und ${backup.userFarms.length} importierten Farmen gespeichert.`,
    });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (parsed.ok) {
      setPending(parsed.backup);
      setMessage(null);
    } else {
      setPending(null);
      setMessage({ tone: 'error', text: parsed.error });
    }
    if (fileInput.current) fileInput.current.value = '';
  };

  const apply = async (mode: 'merge' | 'replace') => {
    if (!pending) return;
    const result = await importBackup(pending, mode);
    setPending(null);
    const what = `${result.farmStates} Farm-Einträge und ${result.localFarms} importierte Farmen`;
    setMessage({
      tone: 'ok',
      text:
        mode === 'merge'
          ? `${what} zusammengeführt. Bei doppelten Einträgen gilt der neuere Stand.`
          : `Daten durch das Backup ersetzt (${what}).`,
    });
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <div className="-mb-4 flex items-center gap-1">
        <Link to="/" aria-label="Zurück zur Übersicht" className="-ml-3 grid size-11 place-items-center rounded-lg hover:bg-surface-2">
          <Icon name="back" className="size-6" />
        </Link>
        <h1 className="text-2xl leading-8 font-medium">Einstellungen</h1>
      </div>

      <Section title="Mein Spiel">
        <p className="mb-3 text-sm text-muted">
          Damit zeigt die Übersicht zuerst die passenden Farmen und warnt, wenn eine Farm für deine Version nicht bestätigt ist.
        </p>
        <Segmented
          label="Meine Edition"
          className="mb-3 w-full"
          value={settings.edition}
          onChange={(edition) => updateSettings({ edition })}
          options={EDITIONS.map((e) => ({ value: e, label: EDITION_LABELS[e] })).reverse()}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <VersionField edition="bedrock" />
          <VersionField edition="java" />
        </div>
      </Section>

      <Section title="Darstellung">
        <Segmented
          label="Farbschema"
          className="w-full"
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'dark', label: 'Dunkel' },
            { value: 'light', label: 'Hell' },
          ]}
        />
      </Section>

      <TextureCard />

      <Section title="Backup für Handy und PC">
        <p className="text-sm leading-5 text-muted">
          Favoriten, Baufortschritt, Notizen und importierte Farmen liegen nur auf diesem Gerät. Speichere ein Backup
          als Datei, schick sie dir selbst (z. B. per E-Mail oder Cloud) und lade sie auf dem anderen Gerät hier wieder ein.
        </p>
        <p className="mt-2 text-sm">
          Auf diesem Gerät: <strong>{entries}</strong> {entries === 1 ? 'Farm' : 'Farmen'} mit eigenen Daten.
        </p>
        {!persistent && (
          <p className="mt-2 flex gap-3 rounded-xl bg-surface p-4 text-sm leading-5">
            <Icon name="warn" className="size-5 shrink-0 text-warn" />
            Dieser Browser erlaubt gerade keinen dauerhaften Speicher (z. B. privater Modus). Deine Daten gehen beim Schließen verloren.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void download()}>
            <Icon name="download" />
            Backup speichern
          </Button>
          <Button onClick={() => fileInput.current?.click()}>
            <Icon name="upload" />
            Backup laden
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Backup-Datei auswählen"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>

        {pending && (
          <div className="mt-4 rounded-xl bg-surface p-4">
            <p className="text-sm">
              Backup vom <strong>{new Date(pending.exportedAt).toLocaleString('de-DE')}</strong> mit{' '}
              {pending.farmStates.length} Farm-Einträgen und {pending.userFarms.length} importierten Farmen. Wie soll es
              geladen werden?
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void apply('merge')}>
                Zusammenführen
              </Button>
              <Button onClick={() => void apply('replace')}>Alles ersetzen</Button>
              <Button variant="ghost" onClick={() => setPending(null)}>
                Abbrechen
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">
              „Zusammenführen“ behält deine Daten und übernimmt pro Farm den neueren Stand. „Alles ersetzen“ löscht die
              Daten auf diesem Gerät und übernimmt auch die Einstellungen aus dem Backup.
            </p>
          </div>
        )}

        {message && (
          <p role="status" className={`mt-3 text-sm ${message.tone === 'ok' ? 'text-accent' : 'text-danger'}`}>
            {message.text}
          </p>
        )}
      </Section>

      <p className="border-t border-line pt-4 text-sm leading-5 text-muted">
        Farmatlas ist ein privates Fanprojekt ohne Verbindung zu Mojang oder Microsoft. Minecraft ist eine Marke von Mojang.
      </p>
    </div>
  );
}
