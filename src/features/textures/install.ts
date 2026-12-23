/** Lädt das Texturpaket samt aller Bilder für die vorhandenen Baupläne und schaltet „Wie im Spiel“ ein. */
import { updateSettings } from '../../db/store';
import type { Farm } from '../../lib/schema';
import { ensurePack } from './usePack';

/** `ok` heißt vollständig; `total` ist 0, wenn schon das Paket nicht erreichbar war. */
export interface InstallResult {
  ok: boolean;
  found: number;
  total: number;
}

export async function installTextures(
  farms: readonly Farm[],
  onProgress?: (done: number, total: number) => void,
): Promise<InstallResult> {
  const index = await ensurePack();
  if (!index) return { ok: false, found: 0, total: 0 };
  const { preloadForFarms } = await import('./preload');
  const { found, total } = await preloadForFarms(farms, index, onProgress);
  const ok = found === total;
  // Erst wenn alles da ist: Bis dahin wären die fehlenden Blöcke rosa.
  if (ok) updateSettings({ textures: 'original' });
  return { ok, found, total };
}
