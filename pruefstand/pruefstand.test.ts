import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Blueprint } from '../src/lib/schema';
import { blockAt, structureFromBlueprint } from '../src/lib/structure';
import { orientStructure } from '../src/lib/transform';
import { evaluate, jobSchema, levelDat, loadJob, withSoil, type Message } from './lauf';
import { blockToWorld, sameBlock, toPlan, toWorld, turnFace } from './pack/scripts/plan.js';

const files = (dir: string, ending: string) =>
  readdirSync(new URL(dir, import.meta.url)).filter((name) => name.endsWith(ending)).map((name) => name.slice(0, -ending.length));
const jobs = files('./auftraege/', '.js');

describe('Aufträge', () => {
  it('gibt es für jede Farm mit Bauplan und für keine andere', () => {
    const farms = files('../data/farms/', '.json').filter((id) => {
      const farm = JSON.parse(readFileSync(new URL(`../data/farms/${id}.json`, import.meta.url), 'utf8')) as { blueprint: unknown };
      return farm.blueprint !== null;
    });
    expect([...new Set(jobs.map((name) => name.split('.')[0]))].sort()).toEqual(farms.sort());
    expect(jobs).toEqual(expect.arrayContaining(farms));
  });

  it.each(jobs)('%s ist gültig', async (name) => {
    await expect(loadJob(name)).resolves.toBeDefined();
  });

  it('zählen den Vorlauf zur Laufzeit', () => {
    expect(jobSchema.safeParse({ tempo: 40, warmup: 24_000, duration: 72_000 }).success).toBe(true);
    expect(jobSchema.safeParse({ tempo: 40, warmup: 72_000, duration: 72_000 }).success).toBe(false);
  });
});

describe('Plan-Koordinaten', () => {
  const plan = structureFromBlueprint({
    format: 'grid', stateSyntax: 'java', start: { x: 0, y: 0, z: 0 },
    palette: { o: 'minecraft:observer[facing=east]', s: 'minecraft:stone', g: 'minecraft:glass' },
    layers: [['o.g', '...', 's..', '..s'], ['...', 'g..', '.o.', '...']],
  } as Blueprint);

  it.each([0, 1, 2, 3].flatMap((rot) => [false, true].map((mirror) => ({ rot, mirror }))))('landen wie in der App: $rot × 90°, gespiegelt $mirror', (o) => {
    const { structure } = orientStructure(plan, { x: 0, y: 0, z: 0 }, o);
    const farm = { origin: { x: -7, y: 80, z: 5 }, planSize: [3, 2, 4], ...o };
    for (let y = 0; y < 2; y++) {
      for (let z = 0; z < 4; z++) {
        for (let x = 0; x < 3; x++) {
          const at = blockToWorld(farm, [x, y, z]);
          const turned = blockAt(structure, at.x + 7, at.y - 80, at.z - 5);
          expect(turned.id).toBe(blockAt(plan, x, y, z).id);
          if (turned.id === 'minecraft:observer') expect(turnFace(farm, 'east').toLowerCase()).toBe(turned.props.facing);
        }
      }
    }
    expect(toPlan(farm, toWorld(farm, [0.25, 1, 3.5]))).toEqual([0.25, 1, 3.5]);
  });
});

it('sameBlock achtet auf jeden Zustand aus dem Plan und übergeht zusätzliche', () => {
  const want = { name: 'hopper', states: { facing_direction: 2 }, water: false };
  expect(sameBlock(want, { ...want, states: { facing_direction: 2, toggle_bit: false } })).toBe(true);
  expect(sameBlock(want, { ...want, states: { facing_direction: 3 } })).toBe(false);
  expect(sameBlock(want, { ...want, water: true })).toBe(false);
  const plain = (name: string, states = {}) => ({ name, states, water: false });
  expect(sameBlock(plain('water'), plain('flowing_water'))).toBe(true);
  expect(sameBlock(plain('unpowered_repeater', { repeater_delay: 1 }), plain('powered_repeater', { repeater_delay: 1 }))).toBe(true);
  expect(sameBlock(plain('redstone_wire', { redstone_signal: 0 }), plain('redstone_wire', { redstone_signal: 9 }))).toBe(true);
  expect(sameBlock(plain('grass_block'), plain('dirt', { dirt_type: 'normal' }))).toBe(true);
  expect(sameBlock(plain('cactus', { age: 0 }), plain('cactus', { age: 3 }))).toBe(true);
  expect(sameBlock(plain('pumpkin'), plain('lit_pumpkin'))).toBe(false);
});

it('withSoil füllt Erde an den Rand und lässt umbaute Gruben offen', () => {
  const layers = [['ssss', 's..s', 'ssss', '....'], ['ssss', 's..s', 'ssss', '....'], ['....', '....', '....', '....']];
  const s = withSoil(structureFromBlueprint({ format: 'grid', stateSyntax: 'java', start: { x: 0, y: 0, z: 0 }, ground: 2, palette: { s: 'minecraft:stone' }, layers } as Blueprint));
  expect(blockAt(s, 0, 0, 3).id).toBe('minecraft:dirt');
  expect(blockAt(s, 0, 1, 3).id).toBe('minecraft:grass_block');
  expect(blockAt(s, 1, 1, 1).id).toBe('minecraft:air');
  expect(blockAt(s, 0, 2, 3).id).toBe('minecraft:air');
});

it('levelDat nennt im Kopf die richtige Länge', () => {
  const file = Buffer.from(levelDat());
  expect(file.readInt32LE(4)).toBe(file.length - 8);
});

describe('evaluate', () => {
  const run = (egg: number, extra: Message[] = []): Message[] => [
    { t: 'placed', place: 1, wrong: 0, examples: [] },
    { t: 'base', place: 1, tick: 36_000, items: { 'minecraft:egg': 10 }, floor: {}, mobs: {} },
    { t: 'end', place: 1, tick: 108_000, items: { 'minecraft:egg': 10 + egg }, floor: {}, mobs: {}, died: {} },
    ...extra,
  ];
  const known = [{ item: 'minecraft:egg', perHour: 100 }];

  it('rechnet ohne den Vorlauf auf eine Stunde um', () => {
    const { lines, problems } = evaluate(run(90), [1], known);
    expect(lines.join('\n')).toContain('Ei: 90 (90), im Katalog 100');
    expect(problems).toEqual([]);
  });

  it('zählt fehlende Beute an anderen Orten als null', () => {
    const second = run(90).map((m) => ({ ...m, place: 2 }) as Message);
    const loot = run(90).map((m): Message => (m.t === 'end' ? { ...m, items: { ...m.items, 'minecraft:bone': 4 } } : m));
    expect(evaluate([...loot, ...second], [1, 2], known).lines.join('\n')).toContain('Knochen: 2 (4 / 0)');
  });

  it('lässt durchfallen, wenn ein einzelner Ort stark abfällt', () => {
    const at = (place: number, eggs: number) => run(eggs).map((m) => ({ ...m, place }) as Message);
    expect(evaluate([...run(100), ...at(2, 100), ...at(3, 60)], [1, 2, 3], known).problems).toEqual([]);
    expect(evaluate([...run(100), ...at(2, 100), ...at(3, 40)], [1, 2, 3], known).problems).toEqual(['Ort 3: Ei nur 40 pro Stunde statt 100']);
  });

  it('lässt durchfallen, was zu wenig liefert, falsch ankommt, fehlschlägt oder ausbleibt', () => {
    expect(evaluate(run(60), [1], known).problems).toHaveLength(1);
    expect(evaluate(run(0), [1], known).problems).toHaveLength(1);
    expect(evaluate(run(90, [{ t: 'check', place: 1, ok: false, text: 'Kein Huhn fehlt' }]), [1], known).problems).toHaveLength(1);
    expect(evaluate(run(90, [{ t: 'error', text: 'Absturz' }]), [1], known).problems).toHaveLength(1);
    expect(evaluate(run(90), [1, 2], known).problems).toEqual(['Ort 2 hat kein Ergebnis geliefert']);
    const wrong = run(90).map((m): Message => (m.t === 'placed' ? { ...m, wrong: 3, examples: [{ at: [0, 0, 0] }] } : m));
    expect(evaluate(wrong, [1], known).problems).toHaveLength(1);
  });

  it('lässt Platz für den Zufall, je mehr gemessen wird, desto weniger', () => {
    const four = [1, 2, 3, 4].flatMap((place) => run(70).map((m) => ({ ...m, place }) as Message));
    expect(evaluate(run(70), [1], known).problems).toEqual([]);
    expect(evaluate(four, [1, 2, 3, 4], known).problems).toEqual([]);
    const few = [1, 2, 3, 4].flatMap((place) => run(68).map((m) => ({ ...m, place }) as Message));
    expect(evaluate(run(68), [1], known).problems).toEqual([]);
    expect(evaluate(few, [1, 2, 3, 4], known).problems).toHaveLength(1);
  });

  it('besteht nicht, wenn eine neue Farm nichts liefert und nichts geprüft wurde', () => {
    const check = (text: string): Message => ({ t: 'check', place: 1, ok: true, text });
    expect(evaluate(run(0, [check('Der Testspieler lebt noch')]), [1], []).problems).toEqual(['Nichts gemessen: kein Ertrag und keine Prüfung']);
    expect(evaluate(run(0, [check('Kein Huhn fehlt')]), [1], []).problems).toEqual([]);
    expect(evaluate(run(5), [1], []).problems).toEqual([]);
  });

  it('besteht nicht, wenn eine neue Farm nur an manchen Orten liefert, auch wenn eine Prüfung stimmt', () => {
    const second = run(0, [{ t: 'check', place: 1, ok: true, text: 'Kein Huhn fehlt' }]).map((m) => ({ ...m, place: 2 }) as Message);
    expect(evaluate([...run(5), ...second], [1, 2], []).problems).toEqual(['Ort 2: kein Ertrag, an anderen Orten schon']);
  });
});
