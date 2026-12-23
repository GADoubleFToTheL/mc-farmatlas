import { useState } from 'react';
import { CONTAINERS_EMPTY, type Structure } from '../../lib/structure';
import { slugify } from '../../lib/localfarm';
import { Button, Fold } from '../../ui/controls';
import { Icon } from '../../ui/Icon';

function download(bytes: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export des (gedrehten) Bauplans als Datei für Litematica bzw. den Bedrock-Konstruktionsblock. */
export function ExportCard({
  structure,
  name,
  bedrockVersion,
  rotated,
}: {
  structure: Structure;
  name: string;
  bedrockVersion: string;
  rotated: boolean;
}) {
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn' | 'error'; lines: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const base = slugify(name);

  const run = async (kind: 'litematic' | 'mcstructure') => {
    setBusy(true);
    try {
      if (kind === 'litematic') {
        const { exportLitematic } = await import('../../lib/exporters/litematic');
        download(await exportLitematic(structure, { name }), `${base}.litematic`);
        const contents = structure.containers?.length ? [CONTAINERS_EMPTY] : [];
        setMessage({
          tone: contents.length > 0 ? 'warn' : 'ok',
          lines: [`${base}.litematic gespeichert. Lege die Datei in den Ordner „schematics“ deiner Minecraft-Installation.`, ...contents],
        });
      } else {
        const { exportMcstructure } = await import('../../lib/exporters/mcstructure');
        const result = exportMcstructure(structure, { bedrockVersion });
        download(result.bytes, `${base}.mcstructure`);
        setMessage({
          tone: result.warnings.length > 0 ? 'warn' : 'ok',
          lines: [`${base}.mcstructure gespeichert.`, ...result.warnings],
        });
      }
    } catch (e) {
      setMessage({ tone: 'error', lines: [`Export fehlgeschlagen: ${e instanceof Error ? e.message : String(e)}`] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Fold title="Als Datei für Minecraft speichern">
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => void run('mcstructure')}>
          <Icon name="download" />
          .mcstructure (Bedrock)
        </Button>
        <Button disabled={busy} onClick={() => void run('litematic')}>
          <Icon name="download" />
          .litematic (Java)
        </Button>
      </div>
      <p className="mt-3 max-w-prose text-sm leading-5 text-muted">
        {rotated && 'Gespeichert wird die gedrehte Fassung. '}
        <strong className="font-medium text-ink">Bedrock:</strong> Die Datei lädst du mit einem Konstruktionsblock in einer Kreativwelt; den
        Import-Knopf gibt es nur unter Windows. <strong className="font-medium text-ink">Java:</strong> Mit der Mod Litematica als Hologramm
        einblenden.
      </p>
      {message && (
        <div role="status" className={`mt-2 text-sm leading-relaxed ${message.tone === 'ok' ? 'text-accent' : message.tone === 'warn' ? 'text-warn' : 'text-danger'}`}>
          {message.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      )}
    </Fold>
  );
}
