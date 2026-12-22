import { describe, expect, it } from 'vitest';
import { bestCorner, groundPlate } from './scenery';
import { structureFromBlueprint } from './structure';

describe('Kulisse', () => {
  it('legt eine Bodenplatte ringsum etwas größer als die Farm', () => {
    const { structure, margin, y } = groundPlate({ size: { x: 20, y: 5, z: 4 } }, 'nether');
    expect(margin).toBe(2);
    expect(structure.size).toEqual({ x: 24, y: 1, z: 8 });
    expect(structure.palette[1]!.id).toBe('minecraft:netherrack');
    expect(structure.blocks.every((b) => b === 1)).toBe(true);
    expect(y).toBe(-1);
  });

  it('umrahmt eine Farm im Boden auf Höhe der Oberfläche', () => {
    const { structure, y } = groundPlate({ size: { x: 3, y: 9, z: 2 }, ground: 9 }, 'overworld');
    expect(y).toBe(8);
    // 5 × 4 Platte mit einem Loch von 3 × 2
    expect([...structure.blocks]).toEqual([1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
  });

  it('schaut von der Seite, auf der die Technik zu sehen ist', () => {
    // Steinwand im Süden, Beobachter und Kolben im Norden dahinter
    const s = structureFromBlueprint({
      format: 'grid',
      stateSyntax: 'java',
      start: { x: 0, y: 0, z: 1 },
      palette: { S: 'minecraft:stone', O: 'minecraft:observer[facing=north]', K: 'minecraft:piston[facing=north]' },
      layers: [
        ['OKO', 'SSS'],
        ['KOK', 'SSS'],
        ['...', 'SSS'],
      ],
    });
    expect(bestCorner(s, () => true)[1]).toBe(-1);
    // Deckt nichts (alles Glas), ist jede Ecke gleich gut – dann bleibt es beim Blick von Südosten.
    expect(bestCorner(s, () => false)).toEqual([1, 1]);
  });
});
