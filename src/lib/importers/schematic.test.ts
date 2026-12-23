import { readFileSync } from 'node:fs';
import { decompress, gzip, nbt, writeNbt } from '../nbt';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formatBlockState } from '../blockstate';
import { computeMaterials } from '../materials';
import { blockAt, blueprintFromStructure, structureFromBlueprint, totalBlocks, type Structure } from '../structure';
import type { Farm } from '../schema';
import { formatFromFileName, importSchematic, SchematicError } from './schematic';

const fixture = (name: string) =>
  new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))));

describe('formatFromFileName', () => {
  it('erkennt die vier Endungen', () => {
    expect(formatFromFileName('Farm.LITEMATIC')).toBe('litematic');
    expect(formatFromFileName('a.schem')).toBe('schem');
    expect(formatFromFileName('a.nbt')).toBe('nbt');
    expect(formatFromFileName('a.mcstructure')).toBe('mcstructure');
    expect(formatFromFileName('a.schematic')).toBeNull();
  });
});

describe('importSchematic – echte .schem-Datei (WorldEdit, Sponge v3)', () => {
  it('liest Größe, Blöcke, Version und Zustände', async () => {
    const r = await importSchematic(fixture('worldedit-v3.schem'), 'worldedit-v3.schem');
    expect(r.format).toBe('schem');
    expect(r.edition).toBe('java');
    expect(r.structure.size).toEqual({ x: 16, y: 4, z: 16 });
    expect(r.blockCount).toBe(1016);
    expect(r.blockCount).toBe(totalBlocks(r.structure));
    expect(r.mcVersion).toBe('1.21.1');
    expect(r.mcVersionExact).toBe(true);
    const states = r.structure.palette.map((s) => formatBlockState(s));
    expect(states[0]).toBe('minecraft:air');
    expect(states).toContain('minecraft:stripped_oak_wood[axis=y]');
    expect(new Set(states).size).toBe(states.length);
  });

  it('erkennt das Format auch ohne passende Endung', async () => {
    const r = await importSchematic(fixture('worldedit-v3.schem'), 'download.bin');
    expect(r.format).toBe('schem');
    expect(r.blockCount).toBe(1016);
  });

  it('ergibt einen gültigen Bauplan und eine Materialliste', async () => {
    const r = await importSchematic(fixture('worldedit-v3.schem'), 'x.schem');
    const bp = blueprintFromStructure(r.structure);
    expect(bp.format).toBe('indexed');
    const back = structureFromBlueprint(bp);
    expect(totalBlocks(back)).toBe(1016);
    const materials = computeMaterials(back);
    expect(materials.items.size).toBeGreaterThan(50);
  });
});

describe('importSchematic – echte .mcstructure-Datei (Bedrock)', () => {
  it('liest die Datei und übersetzt Bedrock-Zustände', async () => {
    const r = await importSchematic(fixture('monument.mcstructure'), 'monument.mcstructure');
    expect(r.format).toBe('mcstructure');
    expect(r.edition).toBe('bedrock');
    expect(r.structure.size).toEqual({ x: 5, y: 9, z: 5 });
    expect(r.blockCount).toBe(94);
    expect(r.mcVersion).toBe('1.20.30');
    expect(r.structure.syntax).toBe('java');
    const states = r.structure.palette.map((s) => formatBlockState(s));
    expect(states).toContain('minecraft:polished_deepslate_slab[type=bottom]');
    expect(states).toContain('minecraft:polished_deepslate_stairs[facing=east,half=bottom]');
    expect(states.some((s) => s.includes('weirdo_direction') || s.includes('vertical_half'))).toBe(false);
    expect(r.warnings).toEqual([]);
  });

  it('nennt alle Originale, wenn mehrere Blöcke denselben übersetzten Zustand ergeben', async () => {
    const ints = (...n: number[]) => nbt.list('int', n.map(nbt.int));
    const anvil = (direction: number) => nbt.compound({ name: nbt.string('minecraft:anvil'), states: nbt.compound({ direction: nbt.int(direction) }), version: nbt.int(1) });
    const root = nbt.compound({
      format_version: nbt.int(1),
      size: ints(2, 1, 1),
      structure: nbt.compound({
        block_indices: nbt.list('list', [ints(0, 1), ints(-1, -1)]),
        palette: nbt.compound({ default: nbt.compound({ block_palette: nbt.list('compound', [anvil(0), anvil(2)]) }) }),
      }),
    });
    const r = await importSchematic(writeNbt(root, { littleEndian: true }), 'amboss.mcstructure');
    expect(r.structure.paletteNotes?.[1]).toContain('direction=0 oder direction=2');
  });

  it('erkennt Bedrock-Dateien auch ohne Endung', async () => {
    const r = await importSchematic(fixture('monument.mcstructure'), 'unbekannt');
    expect(r.format).toBe('mcstructure');
    expect(r.blockCount).toBe(94);
  });
});

describe('importSchematic – gepackte .mcstructure-Datei (Bedrock ab 26.60)', () => {
  it('liest denselben Bauplan heraus, der im Spiel stand', async () => {
    const r = await importSchematic(fixture('bambusfarm-gepackt.mcstructure'), 'bambus.mcstructure');
    const plan = structureFromBlueprint((JSON.parse(readFileSync(fileURLToPath(new URL('../../../data/farms/bambus-beobachter-kolben.json', import.meta.url)), 'utf8')) as Farm).blueprint!);
    expect(r.structure.size).toEqual(plan.size);
    const ids = (s: Structure) => [...s.blocks].map((_, i) => blockAt(s, i % s.size.x, Math.floor(i / (s.size.x * s.size.z)), Math.floor(i / s.size.x) % s.size.z).id);
    expect(ids(r.structure)).toEqual(ids(plan));
    expect((await importSchematic(fixture('bambusfarm-gepackt.mcstructure'), 'unbekannt')).blockCount).toBe(r.blockCount);
  });

  it('meldet beschädigte Daten verständlich', async () => {
    const broken = fixture('bambusfarm-gepackt.mcstructure').map((b, i) => (i > 400 && i < 440 ? b ^ 0xff : b));
    await expect(importSchematic(broken, 'x.mcstructure')).rejects.toThrow('beschädigt');
  });
});

describe('importSchematic – Fehlerfälle', () => {
  const fails = async (bytes: Uint8Array, name: string) => {
    try {
      await importSchematic(bytes, name);
      return null;
    } catch (e) {
      return e;
    }
  };

  it('lehnt leere, fremde und ZIP-Dateien verständlich ab', async () => {
    expect(await fails(new Uint8Array(0), 'a.schem')).toBeInstanceOf(SchematicError);
    expect(await fails(new TextEncoder().encode('hallo welt, das ist kein nbt'), 'a.litematic')).toBeInstanceOf(SchematicError);
    const zip = await fails(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]), 'welt.mcworld');
    expect(zip).toBeInstanceOf(SchematicError);
    expect((zip as Error).message).toContain('ZIP');
  });

  it('bricht das Entpacken ab, bevor eine präparierte Datei den Speicher füllt', async () => {
    const packed = await gzip(new Uint8Array(1000));
    await expect(decompress(packed, 'gzip', 999)).rejects.toThrow(RangeError);
    expect(await decompress(packed, 'gzip', 1000)).toHaveLength(1000);
  });
});
