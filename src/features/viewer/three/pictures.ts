/**
 * Bilder für die Oberfläche: ein Schaubild je Farm und Symbole für Items.
 * Gezeichnet wird auf dem Gerät mit denselben Blockmodellen wie in der 3D-Ansicht;
 * fertige Farmbilder liegen in der Cache-API, damit die Übersicht sofort da ist.
 */
import { Group, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { bestCorner, groundPlate, withoutRoof } from '../../../lib/scenery';
import type { Farm } from '../../../lib/schema';
import { AIR, structureFromBlueprint, type Structure } from '../../../lib/structure';
import { itemTexture } from '../../../lib/textures/items';
import { PACK_VERSION, type PackIndex } from '../../../lib/textures/pack';
import { loadTexture, PICTURE_CACHE } from '../../textures/textureStore';
import { buildVisuals } from '../visuals';
import { BlockScene } from './blockScene';
import { MaterialCache } from './materials';
import { ModelResolver } from './models';

/** Breite in Pixeln, Seitenverhältnis immer 4:3. */
export const PICTURE_WIDTH = { karte: 520, gross: 1200 } as const;
export type PictureSize = keyof typeof PICTURE_WIDTH;

let shared: WebGLRenderer | null = null;

function rendererFor(width: number, height: number): WebGLRenderer {
  shared ??= new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  shared.setPixelRatio(1);
  shared.setSize(width, height, false);
  return shared;
}

// Alle Bilder teilen sich einen WebGL-Kontext und entstehen deshalb nacheinander.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job);
  queue = result.catch(() => undefined);
  return result;
}

/** Stellt die Kamera so, dass der Quader von `min` bis `max` gerade ins Bild passt. */
function frame(camera: OrthographicCamera, direction: Vector3, min: Vector3, max: Vector3, aspect: number, margin: number): void {
  const center = min.clone().add(max).multiplyScalar(0.5);
  const reach = min.distanceTo(max);
  camera.position.copy(center).addScaledVector(direction.normalize(), reach);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    const p = new Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(camera.matrixWorldInverse);
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    bottom = Math.min(bottom, p.y);
    top = Math.max(top, p.y);
  }
  const height = Math.max(top - bottom, (right - left) / aspect) * margin;
  const [cx, cy] = [(left + right) / 2, (top + bottom) / 2];
  Object.assign(camera, { left: cx - (height * aspect) / 2, right: cx + (height * aspect) / 2, top: cy + height / 2, bottom: cy - height / 2, near: 0.1, far: reach * 3 });
  camera.updateProjectionMatrix();
}

/** `complete` ist false, wenn Texturen fehlten: Das Bild taugt für jetzt, gehört aber nicht in den Speicher. */
async function drawFarm(farm: Farm, index: PackIndex | null, width: number): Promise<{ blob: Blob | null; complete: boolean }> {
  if (!farm.blueprint) return { blob: null, complete: true };
  const structure = withoutRoof(structureFromBlueprint(farm.blueprint));
  const { structure: plate, margin, y: plateY } = groundPlate(structure, farm.requirements.dimension[0]!);
  const resolver = new ModelResolver(structure, buildVisuals(structure), index);
  const blocks = new BlockScene(resolver);
  const ground = new BlockScene(new ModelResolver(plate, buildVisuals(plate), index));
  const scene = new Scene();
  const base = new Group();
  base.position.set(-margin, plateY, -margin);
  scene.add(base);
  try {
    await Promise.all([blocks.prepare(), ground.prepare()]);
    blocks.update(scene, { maxLayer: structure.size.y - 1, dimBelow: false });
    ground.update(base, { maxLayer: 0, dimBelow: false });
    const { x, y, z } = structure.size;
    const corner = bestCorner(structure, (p) => resolver.solidPalette(p));
    const height = Math.round(width * 0.75);
    const camera = new OrthographicCamera();
    frame(camera, new Vector3(corner[0] * 0.62, 0.6, corner[1] * 0.78), new Vector3(-margin, Math.min(0, plateY), -margin), new Vector3(x + margin, y, z + margin), width / height, 1.1);
    const renderer = rendererFor(width, height);
    renderer.render(scene, camera);
    const blob = await new Promise<Blob | null>((resolve) => renderer.domElement.toBlob(resolve, 'image/webp', 0.9));
    return { blob, complete: !blocks.materials.incomplete && !ground.materials.incomplete };
  } finally {
    await Promise.all([blocks.dispose(scene), ground.dispose(base)]);
  }
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const farmPictures = new Map<string, Promise<string | null>>();

/** Schaubild der fertigen Farm als Bild-Adresse; null ohne Bauplan oder ohne WebGL. */
export function farmPicture(farm: Farm, index: PackIndex | null, size: PictureSize): Promise<string | null> {
  const width = PICTURE_WIDTH[size];
  const prefix = `${import.meta.env.BASE_URL}__bilder/${farm.id}/${width}/`;
  // Die Zahl steigt, wenn dieselbe Farm anders gezeichnet wird – sonst bliebe das alte Bild im Speicher des Geräts.
  const key = `${prefix}${index ? PACK_VERSION : 'farben'}-4-${hash(JSON.stringify(farm.blueprint))}`;
  let picture = farmPictures.get(key);
  if (!picture) {
    picture = (async () => {
      const cache = 'caches' in globalThis ? await caches.open(PICTURE_CACHE).catch(() => null) : null;
      let blob: Blob | null = (await (await cache?.match(key))?.blob()) ?? null;
      if (!blob) {
        const drawn = await inTurn(() => drawFarm(farm, index, width));
        blob = drawn.blob;
        if (!drawn.complete) {
          farmPictures.delete(key);
        } else if (blob && cache) {
          // Ältere Bilder derselben Farm (anderer Bauplan, andere Darstellung) braucht niemand mehr.
          for (const old of await cache.keys()) if (new URL(old.url).pathname.startsWith(prefix)) await cache.delete(old);
          await cache.put(key, new Response(blob)).catch(() => undefined);
        }
      }
      return blob ? URL.createObjectURL(blob) : null;
    })().catch(() => null);
    farmPictures.set(key, picture);
  }
  return picture;
}

const itemPictures = new Map<string, Promise<string | null>>();

/** Symbol eines Items wie im Inventar: flaches Bild oder räumlich gezeichneter Block. */
export function itemPicture(id: string, index: PackIndex): Promise<string | null> {
  let picture = itemPictures.get(id);
  if (!picture) {
    picture = (async () => {
      const flat = itemTexture(id, index);
      if (flat) return (await loadTexture(flat))?.toDataURL() ?? null;
      return await inTurn(async () => {
        const single: Structure = { size: { x: 1, y: 1, z: 1 }, syntax: 'java', palette: [AIR, { id, props: {} }], blocks: new Uint16Array([1]) };
        const resolved = new ModelResolver(single, buildVisuals(single), index).forPalette(1)!;
        const materials = new MaterialCache();
        const built = await materials.build(resolved.model);
        const scene = new Scene();
        scene.add(new Mesh(built.geometry, built.materials));
        const camera = new OrthographicCamera();
        frame(camera, new Vector3(1, 0.82, 1), new Vector3(0, 0, 0), new Vector3(1, 1, 1), 1, 1.02);
        const renderer = rendererFor(96, 96);
        renderer.render(scene, camera);
        const url = materials.incomplete ? null : renderer.domElement.toDataURL();
        built.geometry.dispose();
        await materials.dispose();
        return url;
      });
    })().catch(() => null);
    itemPictures.set(id, picture);
    void picture.then((url) => {
      if (!url) itemPictures.delete(id);
    });
  }
  return picture;
}
