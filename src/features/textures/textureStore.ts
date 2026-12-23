/**
 * Lädt Mojangs Bedrock-Texturen auf Wunsch direkt von Mojangs GitHub-Repository
 * und legt sie im Browser-Cache dieses Geräts ab. Danach funktioniert alles offline.
 * Nichts davon liegt im Farmatlas-Repo.
 */
import { decodeTga } from '../../lib/textures/tga';
import type { Tint } from '../../lib/textures/blockmodel';
import { PACK_BASE, PACK_FILES, PACK_VERSION, PackIndex, parseLooseJson } from '../../lib/textures/pack';

const CACHE_PREFIX = 'farmatlas-texturen-';
const CACHE_NAME = CACHE_PREFIX + PACK_VERSION;
/** Fertige Farmbilder (siehe viewer/three/pictures.ts); enthalten die Texturen und werden mit ihnen gelöscht. */
export const PICTURE_CACHE = 'farmatlas-bilder-1';
/**
 * Merkt sich, welche Texturen als .tga vorliegen oder fehlen – spart wiederholte Fehlversuche.
 * Die 2 im Namen: In der ersten Fassung der Liste standen auch Netzfehler als „fehlt“.
 */
const KINDS_URL = `${PACK_BASE}__farmatlas_kinds2.json`;

type Kind = 'png' | 'tga' | 'missing';
let kinds: Record<string, Kind> | null = null;
let kindsDirty = false;

async function openCache(): Promise<Cache | null> {
  try {
    return 'caches' in globalThis ? await caches.open(CACHE_NAME) : null;
  } catch {
    return null;
  }
}

async function loadKinds(): Promise<Record<string, Kind>> {
  if (kinds) return kinds;
  const cache = await openCache();
  const hit = await cache?.match(KINDS_URL);
  kinds = hit ? ((await hit.json().catch(() => ({}))) as Record<string, Kind>) : {};
  return kinds;
}

async function saveKinds(): Promise<void> {
  if (!kinds || !kindsDirty) return;
  kindsDirty = false;
  const cache = await openCache();
  await cache?.put(KINDS_URL, new Response(JSON.stringify(kinds), { headers: { 'content-type': 'application/json' } }));
}

/** Erst Cache, dann Netz (und ablegen). null heißt „gibt es nicht“, undefined „gerade nicht erreichbar“. */
async function fetchCached(url: string): Promise<Response | null | undefined> {
  const cache = await openCache();
  const hit = await cache?.match(url);
  if (hit) return hit;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return response.status === 404 ? null : undefined;
    await cache?.put(url, response.clone()).catch(() => undefined);
    return response;
  } catch {
    return undefined;
  }
}

let indexPromise: Promise<PackIndex | null> | null = null;

/** Zuordnung Block → Textur; null, wenn sie weder im Cache noch im Netz erreichbar ist. */
export function loadPackIndex(): Promise<PackIndex | null> {
  indexPromise ??= (async () => {
    const [blocks, terrain] = await Promise.all([fetchCached(PACK_BASE + PACK_FILES.blocks), fetchCached(PACK_BASE + PACK_FILES.terrain)]);
    if (!blocks || !terrain) {
      indexPromise = null;
      return null;
    }
    try {
      return new PackIndex(parseLooseJson(await blocks.text()), parseLooseJson(await terrain.text()));
    } catch {
      indexPromise = null;
      return null;
    }
  })();
  return indexPromise;
}

/** Unter dieser Adresse steht, für welchen Stand der App alle Texturen auf dem Gerät liegen. */
const COMPLETE_URL = `${PACK_BASE}__farmatlas_komplett`;
/** Der Dateiname enthält eine Prüfsumme und ändert sich mit jeder veröffentlichten Fassung. */
const BUILD = import.meta.url;

export async function isPackComplete(): Promise<boolean> {
  const hit = await (await openCache())?.match(COMPLETE_URL);
  return (await hit?.text()) === BUILD;
}

/** Erst jetzt braucht niemand mehr die Texturen einer früheren Paketversion. */
export async function markPackComplete(): Promise<void> {
  await (await openCache())?.put(COMPLETE_URL, new Response(BUILD));
  for (const name of 'caches' in globalThis ? await caches.keys() : []) {
    if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
  }
}

/** Wurde das Paket schon einmal ganz geladen? (ohne Netzabfrage) Nach einem Abbruch bietet die App das Laden wieder an. */
export async function isPackInstalled(): Promise<boolean> {
  return !!(await (await openCache())?.match(COMPLETE_URL));
}

export async function removePack(): Promise<void> {
  indexPromise = null;
  kinds = null;
  images.clear();
  if ('caches' in globalThis) await Promise.all([caches.delete(CACHE_NAME), caches.delete(PICTURE_CACHE)]);
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function applyTint(data: Uint8ClampedArray, tint: Tint): void {
  const [r, g, b] = hexToRgb(tint.color);
  for (let i = 0; i < data.length; i += 4) {
    if (tint.mode === 'mask') {
      // Nur deckende Pixel (das Gras) einfärben, den Rest (die Erde) deckend zeigen.
      if (data[i + 3]! > 0) {
        data[i] = (data[i]! * r) / 255;
        data[i + 1] = (data[i + 1]! * g) / 255;
        data[i + 2] = (data[i + 2]! * b) / 255;
      }
      data[i + 3] = 255;
    } else {
      data[i] = (data[i]! * r) / 255;
      data[i + 1] = (data[i + 1]! * g) / 255;
      data[i + 2] = (data[i + 2]! * b) / 255;
    }
  }
}

/** Bild aus einer Texturdatei; bei Animationen nur das erste. */
async function decode(bytes: Uint8Array<ArrayBuffer>, kind: 'png' | 'tga'): Promise<ImageData> {
  if (kind === 'tga') {
    // Ohne Umweg über ein Canvas: Das würde die Farbe unter durchsichtigen Pixeln löschen,
    // und genau dort liegt bei der Grasblock-Seite die Erde.
    const { width, height, data } = decodeTga(bytes);
    const frame = Math.min(width, height);
    return new ImageData(data.slice(0, width * frame * 4), width, frame);
  }
  const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  // Animierte Texturen sind senkrechte Streifen aus quadratischen Bildern – nur das erste nehmen.
  const frame = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = frame;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, frame);
}

/** Rohbild einer Textur, ohne Einfärbung. */
async function loadRaw(path: string): Promise<ImageData | null> {
  const known = await loadKinds();
  const kind = known[path];
  if (kind === 'missing') return null;
  let gone = true;
  for (const candidate of kind ? [kind] : (['png', 'tga'] as const)) {
    const response = await fetchCached(`${PACK_BASE}${path}.${candidate}`);
    const image = response && (await decode(new Uint8Array(await response.arrayBuffer()), candidate).catch(() => null));
    if (image) {
      if (!kind) {
        known[path] = candidate;
        kindsDirty = true;
      }
      return image;
    }
    if (response !== null) gone = false;
  }
  // Als „fehlt“ nur merken, was es wirklich nicht gibt – sonst lag es am Netz und klappt beim nächsten Mal.
  if (gone) {
    known[path] = 'missing';
    kindsDirty = true;
  }
  return null;
}

const images = new Map<string, Promise<HTMLCanvasElement | null>>();

/** Fertig eingefärbte Textur als Canvas; null, wenn es die Textur nicht gibt. */
export function loadTexture(path: string, tint?: Tint): Promise<HTMLCanvasElement | null> {
  const key = tint ? `${path}|${tint.mode}|${tint.color}` : path;
  let promise = images.get(key);
  if (!promise) {
    promise = (async () => {
      const raw = await loadRaw(path);
      if (!raw) return null;
      const data = new Uint8ClampedArray(raw.data);
      if (tint) applyTint(data, tint);
      const canvas = document.createElement('canvas');
      canvas.width = raw.width;
      canvas.height = raw.height;
      canvas.getContext('2d')!.putImageData(new ImageData(data, raw.width, raw.height), 0, 0);
      return canvas;
    })().catch(() => null); // etwa wenn die Verbindung mitten im Bild abreißt
    images.set(key, promise);
    void promise.then((canvas) => {
      if (!canvas) images.delete(key);
      return saveKinds();
    });
  }
  return promise;
}

async function isOnDevice(path: string): Promise<boolean> {
  const cache = await openCache();
  return !!((await cache?.match(`${PACK_BASE}${path}.png`)) ?? (await cache?.match(`${PACK_BASE}${path}.tga`)));
}

/** Lädt eine Liste von Texturen vorab (für die Offline-Nutzung). Gibt zurück, wie viele auf dem Gerät liegen oder gar nicht existieren. */
export async function preloadTextures(
  paths: ReadonlyArray<{ path: string; tint?: Tint }>,
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  let done = 0;
  let settled = 0;
  const queue = [...paths];
  const worker = async (): Promise<void> => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      // Ein geladenes Bild, das sich nicht zeichnen lässt, darf „Wie im Spiel“ nicht für immer verhindern.
      if ((await loadTexture(item.path, item.tint)) || kinds?.[item.path] === 'missing' || (await isOnDevice(item.path))) settled++;
      onProgress?.(++done, paths.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  await saveKinds();
  return settled;
}
