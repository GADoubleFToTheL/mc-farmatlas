/** Sammelt alle Texturen, die die vorhandenen Baupläne brauchen, und lädt sie vorab. */
import type { Farm } from '../../lib/schema';
import { computeMaterials, containerItems } from '../../lib/materials';
import { groundPlate } from '../../lib/scenery';
import { AIR, structureFromBlueprint, type Structure } from '../../lib/structure';
import type { Tint } from '../../lib/textures/blockmodel';
import { buildMeshData } from '../../lib/textures/meshdata';
import { itemTexture } from '../../lib/textures/items';
import type { PackIndex } from '../../lib/textures/pack';
import { ModelResolver } from '../viewer/three/models';
import { buildVisuals } from '../viewer/visuals';
import { markPackComplete, preloadTextures } from './textureStore';

export function texturesForFarms(farms: readonly Farm[], index: PackIndex): Array<{ path: string; tint?: Tint }> {
  const needed = new Map<string, { path: string; tint?: Tint }>();
  /** Einzelne Blöcke: der Boden unter den Farmen und Items, die im Inventar als Würfel erscheinen. */
  const single = new Set<string>();
  const addItems = (ids: Iterable<string>): void => {
    for (const id of ids) {
      if (!id.startsWith('minecraft:')) continue; // freie Angaben wie „Schwert“ haben kein Bild
      const path = itemTexture(id, index);
      if (path) needed.set(path, { path });
      else single.add(id);
    }
  };
  const addStructure = (structure: Structure): void => {
    for (const { model } of new ModelResolver(structure, buildVisuals(structure), index).allModels()) {
      for (const group of buildMeshData(model)) {
        if (!group.tex.path.startsWith('#')) needed.set(group.material, { path: group.tex.path, tint: group.tex.tint });
      }
    }
  };
  addItems(['minecraft:water_bucket', 'minecraft:lava_bucket']);
  for (const farm of farms) {
    addItems([...farm.outputs, ...(farm.icon ? [farm.icon] : []), ...farm.extras.map((e) => e.item)]);
    if (!farm.blueprint) continue;
    const structure = structureFromBlueprint(farm.blueprint);
    addItems(computeMaterials(structure).items.keys());
    addItems(containerItems(structure).keys());
    addStructure(structure);
    for (const { id } of groundPlate(structure, farm.requirements.dimension[0]!).structure.palette) if (id !== AIR.id) single.add(id);
  }
  const ids = [...single];
  addStructure({
    size: { x: ids.length, y: 1, z: 1 },
    syntax: 'java',
    palette: [AIR, ...ids.map((id) => ({ id, props: {} }))],
    blocks: Uint16Array.from(ids, (_, i) => i + 1),
  });
  return [...needed.values()];
}

export async function preloadForFarms(
  farms: readonly Farm[],
  index: PackIndex,
  onProgress?: (done: number, total: number) => void,
): Promise<{ found: number; total: number }> {
  const list = texturesForFarms(farms, index);
  const found = await preloadTextures(list, onProgress);
  if (found === list.length) await markPackComplete();
  return { found, total: list.length };
}
