/**
 * Zustand des Texturpakets für die Oberfläche: aus, wird geladen, bereit oder Fehler.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { REPO_FARMS } from '../../data/farms';
import { useSettings } from '../../db/store';
import type { PackIndex } from '../../lib/textures/pack';
import { isPackComplete, loadPackIndex } from './textureStore';

export type PackStatus = 'aus' | 'laedt' | 'bereit' | 'fehler';

interface PackState {
  status: PackStatus;
  index: PackIndex | null;
}

let state: PackState = { status: 'aus', index: null };
const listeners = new Set<() => void>();

function set(next: PackState): void {
  state = next;
  for (const l of listeners) l();
}

let pending: Promise<PackIndex | null> | null = null;

/** Lädt die Zuordnung (aus dem Cache oder dem Netz), falls noch nicht geschehen. */
export function ensurePack(): Promise<PackIndex | null> {
  if (state.index) return Promise.resolve(state.index);
  if (pending) return pending;
  set({ status: 'laedt', index: null });
  pending = loadPackIndex()
    .catch(() => null)
    .then((index) => {
      pending = null;
      set(index ? { status: 'bereit', index } : { status: 'fehler', index: null });
      return index;
    });
  return pending;
}

let toppedUp = false;

/** Einmal nach jedem App-Update im Hintergrund: Texturen für neue Farmen oder ein neues Paket nachladen, damit offline nichts fehlt. */
async function topUp(index: PackIndex): Promise<void> {
  if (toppedUp) return;
  toppedUp = true;
  if (await isPackComplete()) return;
  // Erst die Seite aufbauen lassen.
  await new Promise((resolve) => setTimeout(resolve, 4000));
  const { preloadForFarms } = await import('./preload');
  await preloadForFarms(REPO_FARMS, index);
}

export function resetPack(): void {
  set({ status: 'aus', index: null });
}

/** Texturpaket laut Einstellungen; `index` ist nur gesetzt, wenn Original-Texturen aktiv und geladen sind. */
export function usePack(): PackState {
  const { textures } = useSettings();
  const current = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
  useEffect(() => {
    if (textures === 'original' && !state.index) void ensurePack().then((index) => index && topUp(index));
  }, [textures]);
  if (textures !== 'original') return { status: 'aus', index: null };
  // Bis der Effekt oben läuft, gilt das Paket schon als „lädt“ – sonst entstünden Bilder in einfachen Farben.
  return current.status === 'aus' ? { status: 'laedt', index: null } : current;
}
