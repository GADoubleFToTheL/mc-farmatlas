/**
 * Kulisse für Schaubilder und 3D-Ansicht: auf welchem Boden die Farm steht und
 * aus welcher Ecke man am meisten von ihr sieht. Reine Rechnung, ohne three.js.
 */
import type { Dimension } from './schema';
import { AIR, blockIndex, type Size3, type Structure } from './structure';

const GROUND: Record<Dimension, string> = {
  overworld: 'minecraft:grass_block',
  nether: 'minecraft:netherrack',
  end: 'minecraft:end_stone',
};

/**
 * Eine Schicht Boden, ringsum etwas größer als die Farm. Gehört nicht zum Bauplan.
 * Liegt ein Teil der Farm im Boden, umschließt die Schicht sie auf Höhe der Oberfläche.
 * Schwebende Farmen (`ground` 0, im End alle ohne Angabe) bekommen keinen Boden.
 */
export function groundPlate(
  { size, blocks: farm, ground: buried }: Pick<Structure, 'size' | 'blocks' | 'ground'>,
  dimension: Dimension,
): { structure: Structure; margin: number; y: number } {
  const ground = buried ?? 0;
  if (buried === 0 || (dimension === 'end' && !buried)) {
    return { margin: 0, y: 0, structure: { size: { ...size, y: 1 }, syntax: 'java', palette: [AIR], blocks: new Uint16Array(size.x * size.z) } };
  }
  const margin = Math.max(1, Math.round(Math.max(size.x, size.z) / 10));
  const plate: Size3 = { x: size.x + 2 * margin, y: 1, z: size.z + 2 * margin };
  const blocks = new Uint16Array(plate.x * plate.z).fill(1);
  if (ground > 0) {
    for (let z = 0; z < size.z; z++) blocks.fill(0, blockIndex(plate, margin, 0, z + margin), blockIndex(plate, margin + size.x, 0, z + margin));
    // Freie Felder, die bis zum Rand reichen, hebt niemand aus: Dort bleibt der gewachsene Boden. Umbaute Gruben bleiben offen.
    const todo: Array<[number, number]> = [];
    for (let x = 0; x < size.x; x++) todo.push([x, 0], [x, size.z - 1]);
    for (let z = 0; z < size.z; z++) todo.push([0, z], [size.x - 1, z]);
    for (let cell = todo.pop(); cell; cell = todo.pop()) {
      const [x, z] = cell;
      if (x < 0 || z < 0 || x >= size.x || z >= size.z) continue;
      const i = blockIndex(plate, x + margin, 0, z + margin);
      if (blocks[i] !== 0 || farm[blockIndex(size, x, ground - 1, z)] !== 0) continue;
      blocks[i] = 1;
      todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
  }
  return { margin, y: ground - 1, structure: { size: plate, syntax: 'java', palette: [AIR, { id: GROUND[dimension], props: {} }], blocks } };
}

/**
 * Fürs Schaubild: ohne geschlossenes Dach (und ohne die Fackeln darauf), sonst sähe man
 * von dunklen Etagen nur einen Kasten. Ein Dach darf auf zwei Ebenen verteilt sein, etwa mit
 * erhöhtem Glasgang. Ohne Wände zählt es als Dach, wenn drei Ebenen tiefer eine ebenso große
 * Plattform liegt. Kleine Farmen und freie Plattformen bleiben ganz.
 */
export function withoutRoof(s: Structure): Structure {
  const { x: w, z: d } = s.size;
  const area = w * d;
  const cells = Array.from({ length: area }, (_, i) => i);
  const rim = cells.filter((i) => i % w === 0 || i % w === w - 1 || i < w || i >= area - w);
  /** Anteil der Säulen, die zwischen den beiden Ebenen einen Block haben. */
  const filled = (from: number, to: number, columns = cells) =>
    columns.filter((i) => { for (let y = from; y <= to; y++) if (s.blocks[y * area + i] !== 0) return true; return false; }).length / columns.length;
  let top = s.size.y - 1;
  while (top > 0 && filled(top, top) < 0.1) top--;
  if (area < 60) return s;
  for (const y of [top, top - 1]) {
    // Was ganz im Boden liegt, hat Erde statt Wände um sich.
    if (y >= 3 && filled(y, top) >= 0.85 && (s.ground === s.size.y || filled(y - 1, y - 1, rim) > 0.9 || filled(y - 3, y - 3) >= 0.85)) {
      return { ...s, ground: s.ground && Math.min(s.ground, y), size: { ...s.size, y }, blocks: s.blocks.subarray(0, y * area) };
    }
  }
  return s;
}

/** Ecke, von der aus geschaut wird: x 1 = Osten, z 1 = Süden. */
export type Corner = readonly [x: 1 | -1, z: 1 | -1];
const CORNERS: readonly Corner[] = [[1, 1], [-1, 1], [1, -1], [-1, -1]];

/**
 * Die Ecke, aus der schräg von oben die größte Vielfalt an Blöcken zu sehen ist –
 * so zeigt das Bild die Technik und nicht die Rückwand. Ein Block ist verdeckt, wenn
 * auf der Diagonalen zum Betrachter ein deckender Block (`hides`) davorliegt.
 */
export function bestCorner(s: Structure, hides: (paletteIndex: number) => boolean): Corner {
  const { x: w, y: h, z: d } = s.size;
  let best: Corner = CORNERS[0]!;
  let bestScore = -1;
  for (const corner of CORNERS) {
    const seen = new Map<string, number>();
    let above = new Uint8Array(w * d);
    for (let y = h - 1; y >= 0; y--) {
      const row = new Uint8Array(w * d);
      for (let z = 0; z < d; z++) {
        for (let x = 0; x < w; x++) {
          const fx = x + corner[0];
          const fz = z + corner[1];
          const hidden = fx >= 0 && fx < w && fz >= 0 && fz < d && above[fz * w + fx] === 1;
          const p = s.blocks[blockIndex(s.size, x, y, z)]!;
          if (p !== 0 && !hidden) {
            const id = s.palette[p]!.id;
            seen.set(id, (seen.get(id) ?? 0) + 1);
          }
          row[z * w + x] = hidden || (p !== 0 && hides(p)) ? 1 : 0;
        }
      }
      above = row;
    }
    // Die Wurzel belohnt Vielfalt: zehn Beobachter und zehn Kolben schlagen zwanzig Steine.
    const score = [...seen.values()].reduce((sum, n) => sum + Math.sqrt(n), 0);
    if (score > bestScore + 1e-9) {
      best = corner;
      bestScore = score;
    }
  }
  return best;
}
