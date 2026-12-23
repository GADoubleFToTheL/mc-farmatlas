import { describe, expect, it } from 'vitest';
import { bestCorner, groundPlate, withoutRoof } from './scenery';
import { structureFromBlueprint } from './structure';

describe('Kulisse', () => {
  it('legt eine Bodenplatte ringsum etwas größer als die Farm', () => {
    const { structure, margin, y } = groundPlate({ size: { x: 20, y: 5, z: 4 }, blocks: new Uint16Array(400) }, 'nether');
    expect(margin).toBe(2);
    expect(structure.size).toEqual({ x: 24, y: 1, z: 8 });
    expect(structure.palette[1]!.id).toBe('minecraft:netherrack');
    expect(structure.blocks.every((b) => b === 1)).toBe(true);
    expect(y).toBe(-1);
  });

  it('lässt Farmen im End und mit ground 0 schweben, außer der Plan verlangt Boden', () => {
    const farm = { size: { x: 3, y: 1, z: 3 }, blocks: new Uint16Array(9).fill(1) };
    expect(groundPlate(farm, 'end').structure.blocks.every((b) => b === 0)).toBe(true);
    expect(groundPlate({ ...farm, ground: 0 }, 'nether').structure.blocks.every((b) => b === 0)).toBe(true);
    expect(groundPlate(farm, 'nether').structure.blocks.every((b) => b === 1)).toBe(true);
    expect(groundPlate({ ...farm, ground: 1 }, 'end').structure.palette[1]!.id).toBe('minecraft:end_stone');
  });

  it('umrahmt eine Farm im Boden auf Höhe der Oberfläche', () => {
    // Zwei Ebenen, die untere liegt im Boden: links ein Ring um eine Grube, rechts zwei Spalten frei
    const farm = [1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0];
    const { structure, y } = groundPlate({ size: { x: 5, y: 2, z: 3 }, blocks: Uint16Array.from([...farm, ...farm]), ground: 1 }, 'overworld');
    expect(y).toBe(0);
    const rows = Array.from({ length: 5 }, (_, z) => [...structure.blocks.slice(z * 7, z * 7 + 7)].join(''));
    // Wo die Farm steht und in ihrer Grube liegt kein Boden, daneben schon
    expect(rows).toEqual(['1111111', '1000111', '1000111', '1000111', '1111111']);
  });

  it('zeigt große geschlossene Farmen ohne Dach, kleine und offene ganz', () => {
    const farm = (width: number, roof: string, wall = 'S', ground?: number) => {
      const full = (c: string) => Array.from({ length: width }, () => c.repeat(width));
      const room = [wall.repeat(width), ...Array.from({ length: width - 2 }, () => `${wall}${'.'.repeat(width - 2)}${wall}`), wall.repeat(width)];
      const torches = ['t'.repeat(width), ...full('.').slice(1)];
      return structureFromBlueprint({
        format: 'grid',
        stateSyntax: 'java',
        start: { x: 0, y: 0, z: 0 },
        palette: { S: 'minecraft:stone', t: 'minecraft:torch' },
        layers: [full('S'), room, room, full(roof), torches],
        ...(ground ? { ground } : {}),
      });
    };
    const closed = withoutRoof(farm(12, 'S'));
    expect(closed.size.y).toBe(3);
    expect(closed.blocks).toHaveLength(3 * 144);
    expect(withoutRoof(farm(5, 'S')).size.y).toBe(5);
    expect(withoutRoof(farm(12, '.')).size.y).toBe(5);
    // Ganz im Boden ist es die Erdoberfläche; der Boden schließt dann an die oberste Ebene an, die noch da ist
    expect(withoutRoof(farm(12, 'S', '.', 5))).toMatchObject({ size: { y: 3 }, ground: 3 });
  });

  it('lässt freie Plattformen ganz, nimmt aber ein Dach ohne Wände darüber weg', () => {
    const plate = Array.from({ length: 9 }, () => 'S'.repeat(9));
    const column = plate.map((row, z) => (z === 4 ? '....S....' : '.'.repeat(row.length)));
    const farm = (...layers: string[][]) =>
      structureFromBlueprint({ format: 'grid', stateSyntax: 'java', start: { x: 4, y: 0, z: 4 }, palette: { S: 'minecraft:stone' }, layers });
    expect(withoutRoof(farm(column, column, column, plate)).size.y).toBe(4);
    expect(withoutRoof(farm(column, plate, column, column, plate)).size.y).toBe(4);
  });

  it('erkennt ein Dach, das sich auf zwei Ebenen verteilt', () => {
    const rows = (row: (z: number) => string) => Array.from({ length: 9 }, (_, z) => row(z));
    const gang = (z: number) => z > 2 && z < 6;
    const house = structureFromBlueprint({
      format: 'grid',
      stateSyntax: 'java',
      start: { x: 0, y: 0, z: 0 },
      palette: { S: 'minecraft:stone' },
      layers: [rows(() => 'S'.repeat(9)), rows((z) => (z % 8 ? 'S.......S' : 'S'.repeat(9))), rows((z) => (z % 8 ? 'S.......S' : 'S'.repeat(9))), rows((z) => (gang(z) ? '.' : 'S').repeat(9)), rows((z) => (gang(z) ? 'S' : '.').repeat(9))],
    });
    expect(withoutRoof(house).size.y).toBe(3);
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
