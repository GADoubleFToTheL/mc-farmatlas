/**
 * Prüft die echten Farm-Dateien: Jede muss dem Schema entsprechen, und aus
 * jedem Bauplan müssen sich Struktur und Materialliste berechnen lassen.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { summarize } from '../lib/catalog';
import { computeMaterials } from '../lib/materials';
import type { LocalFarmRecord } from '../lib/localfarm';
import { validateFarm } from '../lib/schema';
import { blockAt, structureFromBlueprint } from '../lib/structure';
import { transformDirection } from '../lib/transform';
import { isAir } from '../lib/blockstate';
import { buildCatalog, REPO_FARMS } from './farms';

const dir = fileURLToPath(new URL('../../data/farms/', import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const STEP = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] } as const;

it('Ein angehängter Import bleibt als eigene Farm erreichbar, wenn der Katalog später selbst einen Bauplan bekommt', () => {
  const farm = REPO_FARMS.find((f) => f.blueprint)!;
  const id = `import:${farm.id}`;
  const info = { fileName: 'a.nbt', importedAt: 1, format: 'nbt', version: null, entities: [], notes: [] } as unknown as LocalFarmRecord['info'];
  const { summaries } = buildCatalog([farm], new Map([[id, { id, attachedTo: farm.id, farm, info }]]));
  expect(summaries.map((s) => [s.farm.id, s.farm.name, s.local?.kind])).toEqual([
    [farm.id, farm.name, undefined],
    [id, `${farm.name} (dein Import)`, 'eigen'],
  ]);
});

describe('Farm-Dateien', () => {
  it('sind vorhanden', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    it(file, () => {
      const result = validateFarm(JSON.parse(readFileSync(dir + file, 'utf8')));
      if (!result.ok) throw new Error(result.problems.map((p) => `${p.path}: ${p.message}`).join('\n'));
      const { farm } = result;
      expect(`${farm.id}.json`).toBe(file);
      expect(farm.status).toBe('ungeprueft');

      const summary = summarize(farm);
      if (!farm.blueprint) {
        expect(summary.hasBlueprint).toBe(false);
        return;
      }
      const structure = structureFromBlueprint(farm.blueprint);
      expect(summary.size).toEqual({ width: structure.size.x, height: structure.size.y, depth: structure.size.z });
      const { x, y, z } = farm.blueprint.start;
      expect(isAir(blockAt(structure, x, y, z))).toBe(false);

      // Summe der Ebenen = Gesamtliste
      const total = computeMaterials(structure);
      const perLayer = new Map<string, number>();
      let water = 0;
      for (let layer = 0; layer < structure.size.y; layer++) {
        const m = computeMaterials(structure, layer);
        water += m.fluids.water;
        for (const [item, n] of m.items) perLayer.set(item, (perLayer.get(item) ?? 0) + n);
      }
      expect(Object.fromEntries(perLayer)).toEqual(Object.fromEntries(total.items));
      expect(water).toBe(total.fluids.water);
      expect(total.items.size).toBeGreaterThan(0);

      // Jede halbe Doppeltruhe hat ihre andere Hälfte neben sich, sonst zeigt das Bild zwei halbe Truhen.
      structure.blocks.forEach((_, i) => {
        const cx = i % structure.size.x;
        const cy = Math.floor(i / (structure.size.x * structure.size.z));
        const cz = Math.floor(i / structure.size.x) % structure.size.z;
        const { id, props: { type, facing } } = blockAt(structure, cx, cy, cz);
        if (!id.endsWith('chest') || (type !== 'left' && type !== 'right')) return;
        const [dx, dz] = STEP[transformDirection(facing as keyof typeof STEP, type === 'left' ? 'rotate-cw' : 'rotate-ccw')];
        expect(blockAt(structure, cx + dx, cy, cz + dz), `Truhe bei ${cx}/${cy}/${cz}`)
          .toMatchObject({ id, props: { facing, type: type === 'left' ? 'right' : 'left' } });
      });
    });
  }
});
