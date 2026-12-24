/**
 * Läuft im Spiel: baut die Farm an jedem Ort auf, vergleicht sie mit dem Plan, führt den Ablauf des Auftrags aus
 * und meldet, was herauskommt. Der Starter (lauf.ts) legt job.js und data.js daneben und liest die Meldungen mit.
 */
import * as mc from '@minecraft/server';
import { LookDuration, spawnSimulatedPlayer } from '@minecraft/server-gametest';
import { COMMANDS, FARMS } from './data.js';
import job from './job.js';
import { atRest, blockText, blockToWorld, sameBlock, toPlan, toWorld, turnFace } from './plan.js';

const { BlockPermutation, GameMode, ItemStack, system, world } = mc;
const XP = 'farmatlas:xp';
const NOT_A_MOB = ['minecraft:player', 'minecraft:item', 'minecraft:xp_orb', 'minecraft:arrow'];

/** Items, deren Block anders heißt. */
const BLOCK_OF = { redstone: 'redstone_wire', water_bucket: 'water', lava_bucket: 'lava' };

const full = (id) => (id.includes(':') ? id : `minecraft:${id}`);
const wait = (ticks) => system.waitTicks(Math.max(1, ticks));
const addTo = (sum, item, count) => { sum[item] = (sum[item] ?? 0) + count; };
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** Blickrichtung von a nach b, Länge 1. */
const toward = (a, b) => {
  const d = minus(b, a);
  const length = Math.hypot(d.x, d.y, d.z);
  return { x: d.x / length, y: d.y / length, z: d.z / length };
};
/** Gibt dem Testspieler etwas in die Hand. Es zählt nicht zum Ertrag. */
function hand(f, item) {
  f.hand = full(item);
  f.tester.setItem(new ItemStack(f.hand, 1), 0, true);
}

/** Meldung an den Starter. Lange Zeilen gehen in Stücken hinaus, sonst schneidet die Konsole sie ab. */
function say(message) {
  const text = JSON.stringify(message);
  const id = Math.random().toString(36).slice(2, 8);
  const parts = Math.ceil(text.length / 900);
  for (let i = 0; i < parts; i++) console.warn(`@@${id}|${i}|${parts}|${text.slice(i * 900, (i + 1) * 900)}`);
}
const fail = (f, error) => say({ t: 'error', place: f?.place, text: `${error}\n${error?.stack ?? ''}` });

/** Block in der Welt als { name, states, water } – so steht auch das Soll in data.js. */
const infoOf = (block) => (block
  ? { name: block.typeId.replace('minecraft:', ''), states: block.permutation.getAllStates(), water: block.isWaterlogged }
  : { name: 'nicht geladen', states: {}, water: false });
const containerOf = (block) => block?.getComponent('minecraft:inventory')?.container;

function itemsIn(container) {
  const sum = {};
  for (let i = 0; i < (container?.size ?? 0); i++) {
    const stack = container.getItem(i);
    if (stack) addTo(sum, stack.typeId, stack.amount);
  }
  return sum;
}

/** Geht die Blöcke der Farm durch, von unten nach oben. */
function scan(f, visit, layers = f.size[1]) {
  const [w, , d] = f.size;
  for (let i = 0; i < w * layers * d; i++) {
    const offset = [i % w, Math.floor(i / (w * d)), Math.floor(i / w) % d];
    visit(f.dim.getBlock({ x: f.origin.x + offset[0], y: f.origin.y + offset[1], z: f.origin.z + offset[2] }), i, offset);
  }
}

/** Alle Behälter der Farm. Eine Doppeltruhe zeigt in beiden Hälften denselben Inhalt und zählt nur einmal. */
function findContainers(f) {
  const found = [];
  scan(f, (block, _, at) => {
    const size = block?.isAir ? 0 : containerOf(block)?.size;
    if (!size) return;
    // Beide Hälften schauen in dieselbe Richtung und liegen quer dazu nebeneinander.
    const facing = block.permutation.getState('minecraft:cardinal_direction');
    const [along, across] = facing === 'north' || facing === 'south' ? [0, 2] : [2, 0];
    const half = size === 54 && found.find((c) => c.size === 54 && !c.paired && c.block.typeId === block.typeId && c.facing === facing
      && c.at[1] === at[1] && c.at[across] === at[across] && Math.abs(c.at[along] - at[along]) === 1);
    if (half) half.paired = true;
    else found.push({ at, size, block, facing });
  });
  return found;
}

/** Stimmt die Farm in der Welt mit dem Plan überein? Liefert die abweichenden Blöcke der untersten Ebenen, sonst aller. */
function compare(f, layers) {
  const wrong = [];
  scan(f, (block, i, at) => {
    const want = f.palette[f.blocks[i]];
    const got = infoOf(block);
    if (want ? !sameBlock(want, got) : atRest(got.name) !== 'air') wrong.push({ at, want: want ? blockText(want) : 'air', got: blockText(got) });
  }, layers);
  return wrong;
}

/** Was die Farm bisher geliefert hat: Behälter, Taschen und Erfahrung des Testspielers, dazu im Auftrag Gezähltes. */
function count(f) {
  const sum = { ...f.counted };
  for (const c of f.containers) for (const [item, n] of Object.entries(itemsIn(containerOf(c.block)))) addTo(sum, item, n);
  if (f.tester?.isValid) {
    const bag = f.tester.getComponent('minecraft:inventory').container;
    for (const [item, n] of Object.entries(itemsIn(bag))) addTo(sum, item, n);
    const held = bag.getItem(0);
    // Nach dem Ausgießen liegt dort der leere Eimer.
    const poured = held?.typeId === 'minecraft:bucket' && f.hand?.endsWith('_bucket');
    if (held && (held.typeId === f.hand || poured)) addTo(sum, held.typeId, -held.amount);
    addTo(sum, XP, f.tester.getTotalXp());
  }
  return sum;
}

/** Mobs und liegende Items in der Farm und bis vier Blöcke darum herum. */
function around(f) {
  const mobs = {};
  const floor = {};
  const from = { x: f.origin.x - 4, y: f.origin.y - 4, z: f.origin.z - 4 };
  for (const e of f.dim.getEntities({ location: from, volume: { x: f.size[0] + 7, y: f.size[1] + 7, z: f.size[2] + 7 } })) {
    const stack = e.getComponent('minecraft:item')?.itemStack;
    if (stack) addTo(floor, stack.typeId, stack.amount);
    else if (e.typeId !== 'minecraft:player') addTo(mobs, e.typeId, 1);
  }
  return { mobs, floor };
}

/** Der Testspieler stellt sich hin, schaut auf einen Punkt und klickt mit dem Block in der Hand – wie ein echter Spieler. */
async function placeByHand(f, step) {
  const p = f.tester;
  const aim = toWorld(f, step.aim);
  if (step.stand) {
    p.teleport(toWorld(f, step.stand), { facingLocation: aim });
    await wait(3);
  }
  p.lookAtLocation(aim);
  await wait(4);
  hand(f, step.item);
  await wait(2);
  const want = step.result && expected(f, step.result);
  const placed = BLOCK_OF[step.item] ?? step.item;
  // Ein Hilfsblock steht nicht im Plan, oder dort kommt später etwas anderes hin.
  const helper = !want || atRest(want.name) !== atRest(placed);
  const eye = { ...p.location, y: p.location.y + (step.sneak ? 1.27 : 1.62) };
  // Weiter als fünf Blöcke reicht kein Arm. maxDistance hilft dabei nicht: Es zählt durchquerte Blöcke, nicht die Länge.
  const far = Math.hypot(...Object.values(minus(aim, eye))) > 5;
  const hit = far ? undefined : f.dim.getBlockFromRay(eye, toward(eye, aim), { maxDistance: 15, includePassableBlocks: true });
  if (hit && step.sneak) {
    // Schleichend etwas setzen kann der Testspieler nicht. Die freie Sicht auf die Fläche prüft der Strahl, den Block setzen wir selbst.
    const target = hit.block[{ Up: 'above', Down: 'below', North: 'north', South: 'south', West: 'west', East: 'east' }[hit.face]]();
    if (target?.isAir) target.setPermutation(helper ? BlockPermutation.resolve(full(placed)) : BlockPermutation.resolve(full(want.name), want.states));
  } else if (hit) {
    p.useItemInSlotOnBlock(0, hit.block.location, hit.face, hit.faceLocation);
  }
  await wait(3);
  if (!step.result) return;
  const at = blockToWorld(f, step.result);
  for (let i = 0; i < (step.clicks ?? 0); i++) {
    p.interactWithBlock(at);
    await wait(2);
  }
  const got = infoOf(f.dim.getBlock(at));
  const ok = (helper && got.name === placed) || (want && sameBlock(want, got));
  const seen = hit ? `Blick trifft ${hit.block.typeId.replace('minecraft:', '')} (${hit.face})` : far ? 'Zu weit weg' : 'Blick trifft nichts';
  say({ t: 'check', place: f.place, ok, text: `${step.item} sitzt auf ${step.result}`, value: ok ? undefined : `${seen}, dort ist ${blockText(got)}` });
}

/** Block, der laut Plan an diesem Ort steht; undefined bei Luft. */
function expected(f, q) {
  const at = minus(blockToWorld(f, q), f.origin);
  return f.palette[f.blocks[(at.y * f.size[2] + at.z) * f.size[0] + at.x]] ?? undefined;
}

/** Alles, was ein Auftrag benutzen kann. Orte sind Plan-Koordinaten [x, y, z] wie im Bauplan, gezählt ab 0. */
function toolsFor(f) {
  const { dim } = f;
  const center = (q) => { const b = blockToWorld(f, q); return { x: b.x + 0.5, y: b.y, z: b.z + 0.5 }; };
  /** Bereich zwischen zwei Blöcken (beide eingeschlossen) als Suchbereich für Mobs. `volume` zählt vom ersten bis zum letzten Block. */
  const area = (from, to) => {
    const a = blockToWorld(f, from);
    const b = blockToWorld(f, to);
    const low = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) };
    return { location: low, volume: { x: Math.abs(a.x - b.x), y: Math.abs(a.y - b.y), z: Math.abs(a.z - b.z) } };
  };
  const t = {
    mc,
    dim,
    get tester() { return f.tester; },
    get tick() { return system.currentTick - f.start; },
    wait,
    until: (tick) => wait(tick - t.tick),
    every(ticks, action) {
      const run = system.runInterval(() => {
        try { action(); } catch (error) { system.clearRun(run); fail(f, error); }
      }, ticks);
      f.runs.push(run);
    },
    pos: (q) => blockToWorld(f, q),
    point: (q) => toWorld(f, q),
    toPlan: (location) => toPlan(f, location),
    block: (q) => dim.getBlock(blockToWorld(f, q)),
    log: (value) => say({ t: 'log', place: f.place, tick: t.tick, value }),
    check: (text, ok, value) => say({ t: 'check', place: f.place, ok: Boolean(ok), text, value }),
    /** Führt einen Spielbefehl aus; {x,y,z} darin sind Plan-Koordinaten. Liefert die Zahl der Treffer. */
    command: (text) => dim.runCommand(text.replace(/\{([^}]+)\}/g, (_, q) => Object.values(blockToWorld(f, q.split(',').map(Number))).join(' '))).successCount,

    /** Testspieler dazustellen. Ohne Boden unter den Füßen bekommt er einen Glasblock. */
    async join(q, { mode = 'Survival', look } = {}) {
      const at = center(q);
      const below = dim.getBlock({ ...at, y: at.y - 1 });
      if (below?.isAir) below.setType('minecraft:glass');
      if (f.tester) f.tester.setGameMode(GameMode[mode]);
      else f.tester = spawnSimulatedPlayer({ dimension: dim, ...at }, `Tester ${f.place}`, GameMode[mode]);
      // Neu dazugekommen, steht er auf der Ecke des Blocks statt in der Mitte.
      f.tester.teleport(at);
      await wait(5);
      if (look) f.tester.lookAtLocation(toWorld(f, look));
    },
    async summon(type, q, { count: n = 1, event, pause = 0 } = {}) {
      const made = [];
      for (let i = 0; i < n; i++) {
        made.push(dim.spawnEntity(full(type), center(q), event ? { spawnEvent: event } : undefined));
        if (pause) await wait(pause);
      }
      return made;
    },
    /** Ein erwachsener Dorfbewohner ohne Beruf. Das Spiel würfelt, deshalb so lange, bis es passt. */
    async villager(q) {
      for (;;) {
        const e = dim.spawnEntity('minecraft:villager_v2', center(q), { spawnEvent: 'minecraft:spawn_from_village' });
        await wait(1);
        if (e.isValid && e.getComponent('minecraft:variant')?.value === 0 && !e.hasComponent('minecraft:is_baby')) return e;
        if (e.isValid) e.remove();
      }
    },
    put(q, item, n = 1, { slot, name } = {}) {
      const container = containerOf(dim.getBlock(blockToWorld(f, q)));
      for (let left = n; left > 0;) {
        const stack = new ItemStack(full(item), 1);
        stack.amount = Math.min(left, stack.maxAmount);
        left -= stack.amount;
        if (name) stack.nameTag = name;
        if (slot !== undefined) container.setItem(slot, stack);
        else if (container.addItem(stack)) throw new Error(`${item} passt nicht mehr in den Behälter ${q}`);
      }
    },
    drop: (q, item, n = 1) => dim.spawnItem(new ItemStack(full(item), n), { ...center(q), y: blockToWorld(f, q).y + 0.5 }),
    content: (q) => itemsIn(containerOf(dim.getBlock(blockToWorld(f, q)))),
    /** Alles, was gerade in Behältern und Taschen liegt, samt dem bisher Gezählten. */
    count: () => count(f),
    /** Leert Behälter und zählt den Inhalt zum Ertrag – für Farmen, deren Truhe im Lauf voll würde. */
    collect(...places) {
      for (const q of places) {
        const container = containerOf(dim.getBlock(blockToWorld(f, q)));
        for (const [item, n] of Object.entries(itemsIn(container))) addTo(f.counted, item, n);
        container.clearAll();
      }
    },
    /** Zählt Ertrag, der in keinem Behälter landet, etwa volle Kessel. */
    gained: (item, n = 1) => addTo(f.counted, full(item), n),
    mobs: (type, from, to) => dim.getEntities({ type: full(type), ...(from ? area(from, to ?? from) : { location: f.origin, maxDistance: 96 }) }),

    /** Rechtsklick des Testspielers auf einen Block, auf Wunsch mit einem Item in der Hand. */
    async use(q, { item, face } = {}) {
      const at = blockToWorld(f, q);
      const side = face && turnFace(f, face);
      if (!item) return f.tester.interactWithBlock(at, side);
      hand(f, item);
      await wait(2);
      return f.tester.useItemInSlotOnBlock(0, at, side);
    },
    /** Stellt einen Spawner auf ein Monster ein, so wie man es im Kreativmodus mit einem Spawn-Ei macht. */
    async setSpawner(q, type) {
      const at = center(q);
      f.tester = spawnSimulatedPlayer({ dimension: dim, ...at, y: at.y + 1 }, `Tester ${f.place}`, GameMode.Creative);
      await wait(5);
      await t.use(q, { item: `${type}_spawn_egg`, face: 'up' });
      await wait(2);
      f.tester.getComponent('minecraft:inventory').container.clearAll();
    },
    /**
     * Füttert wie ein Mensch: Der Testspieler lockt die Tiere mit dem Futter an und klickt dann jedes ausgewachsene an, das
     * nah genug steht. Was der Klick trifft, entscheidet das Spiel: Steht ein anderes Tier davor, bekommt das vordere das Futter.
     */
    async feed(type, from, to, item) {
      hand(f, item);
      await wait(80);
      // Zweimal reihum, denn die Tiere drängeln.
      for (const e of [...t.mobs(type, from, to), ...t.mobs(type, from, to)]) {
        if (!e.isValid || e.hasComponent('minecraft:is_baby')) continue;
        const { center: c } = e.getAABB();
        const eye = { ...f.tester.location, y: f.tester.location.y + 1.62 };
        if (Math.hypot(...Object.values(minus(c, eye))) > 3.4) continue;
        hand(f, item);
        f.tester.lookAtLocation({ ...c, y: c.y + 0.3 }, LookDuration.Instant);
        await wait(2);
        f.tester.interact();
        await wait(2);
      }
      // Der Stock hält das Fach besetzt. Sonst läge dort bald etwas Aufgehobenes, und die nächste Fütterung überschriebe es.
      hand(f, 'stick');
    },
    /** Baut denselben Block immer wieder ab, sobald er nachgewachsen ist. */
    dig(q, { every = 10, item, face } = {}) {
      const at = blockToWorld(f, q);
      if (item) hand(f, item);
      t.every(every, () => { if (!dim.getBlock(at).isAir) f.tester.breakBlock(at, face && turnFace(f, face)); });
    },
    /**
     * Der Testspieler kämpft wie ein Mensch: Er schlägt nach dem nächsten Mob im Bereich, den er sieht und mit drei
     * Blöcken Reichweite trifft. Stößt ihn etwas weg, stellt er sich wieder hin. Hunger hat er keinen, denn auch ein
     * Mensch isst zwischendurch.
     */
    fight(from, to, { every = 10, weapon = 'iron_sword' } = {}) {
      const p = f.tester;
      const zone = area(from, to);
      const stand = { ...p.location };
      f.fight = { hits: 0, missed: 0, hidden: 0, pushed: 0, lowestHealth: 20 };
      p.addEffect('minecraft:saturation', 20_000_000, { amplifier: 5, showParticles: false });
      t.every(every, () => {
        if (!p.isValid) return;
        if (Math.hypot(...Object.values(minus(p.location, stand))) > 0.2) {
          f.fight.pushed++;
          p.teleport(stand);
          return;
        }
        f.fight.lowestHealth = Math.min(f.fight.lowestHealth, p.getComponent('minecraft:health').currentValue);
        if (p.getComponent('minecraft:inventory').container.getItem(0)?.typeId !== full(weapon)) hand(f, weapon);
        const eye = { ...p.location, y: p.location.y + 1.62 };
        const distance = (e) => Math.hypot(e.location.x - eye.x, e.location.z - eye.z);
        const near = dim.getEntities({ ...zone, excludeTypes: NOT_A_MOB }).sort((a, b) => distance(a) - distance(b));
        for (const e of near) {
          const { center: c, extent } = e.getAABB();
          // Der Punkt des Körpers, der den Augen am nächsten ist, ein Stück unter der Haut
          const side = (axis) => Math.min(Math.max(eye[axis], c[axis] - extent[axis] + 0.05), c[axis] + extent[axis] - 0.05);
          for (const height of [-0.94, -0.8, -0.5, 0, 0.5, 0.9]) {
            const aim = { x: side('x'), y: c.y + height * extent.y, z: side('z') };
            const seen = dim.getEntitiesFromRay(eye, toward(eye, aim), { maxDistance: 3, ignoreBlockCollision: false, excludeTypes: NOT_A_MOB.slice(0, 3) })[0];
            if (seen?.entity.typeId !== e.typeId) continue;
            p.lookAtLocation(aim);
            if (p.attackEntity(seen.entity)) f.fight.hits++;
            else f.fight.missed++;
            return;
          }
        }
        if (near.length) f.fight.hidden++;
      });
    },
    /** Meldet jede Änderung dieser Blöcke mit Zeitpunkt – hilft bei der Fehlersuche an Redstone. */
    watch(...places) {
      const last = new Map();
      t.every(1, () => {
        for (const q of places) {
          const now = blockText(infoOf(t.block(q)));
          if (last.get(q) !== now) t.log({ block: q, is: now });
          last.set(q, now);
        }
      });
    },
    /**
     * Baut Schritt für Schritt von Hand nach und vergleicht danach mit dem Plan. Ein Schritt ist
     *   { item, stand, aim, result }  hinstellen, auf den Punkt `aim` schauen, klicken; der Block muss auf `result` landen.
     *                                 `sneak: true` für alles, was man nur beim Schleichen ansetzen kann,
     *                                 `clicks: n` klickt den fertigen Block noch so oft an (Repeater, Komparator, Falltür)
     *   { clear: [orte] }             Blöcke entfernen (Erde, Hilfsblöcke und Teile, die gleich gesetzt werden)
     *   { set: 'block', at: [orte] }  Blöcke hinstellen, an denen es nichts zu prüfen gibt
     *   { ignore: [orte] }            hier darf am Ende etwas anderes sein als im Plan
     *   { wait: ticks }
     * Baut der Auftrag nicht bis ganz oben, zählen beim Vergleich nur die Ebenen bis zum höchsten gesetzten Block.
     */
    async build(steps) {
      let layers = f.built ?? f.size[1];
      const ignored = steps.flatMap((step) => step.ignore ?? []).map((q) => String(Object.values(minus(blockToWorld(f, q), f.origin))));
      for (const step of steps) {
        if (step.clear) for (const q of step.clear) dim.setBlockType(blockToWorld(f, q), 'minecraft:air');
        else if (step.set) {
          for (const q of step.at) dim.setBlockType(blockToWorld(f, q), full(step.set));
          layers = Math.max(layers, ...step.at.map((q) => q[1] + 1));
        } else if (step.item) {
          await placeByHand(f, step);
          layers = Math.max(layers, (step.result?.[1] ?? 0) + 1);
        }
        await wait(step.wait ?? 2);
      }
      const wrong = compare(f, layers).filter((w) => !ignored.includes(String(w.at)));
      t.check('Der Nachbau gleicht dem Plan', wrong.length === 0, wrong.slice(0, 20));
      f.containers = findContainers(f);
    },
  };
  return t;
}

async function runFarm(f) {
  const { origin: o, size } = f;
  const dim = world.getDimension(f.dimension);
  Object.assign(f, { dim, counted: {}, runs: [] });
  const edge = Math.max(16, f.meadow ?? 0);
  await world.tickingAreaManager.createTickingArea(`ort${f.place}`, {
    dimension: dim, from: { x: o.x - edge, y: o.y, z: o.z - edge }, to: { x: o.x + size[0] + edge, y: o.y, z: o.z + size[2] + edge },
  });
  if (f.meadow) {
    for (let y = -3; y < f.ground; y++) {
      dim.runCommand(`fill ${o.x - f.meadow} ${o.y + y} ${o.z - f.meadow} ${o.x + size[0] + f.meadow - 1} ${o.y + y} ${o.z + size[2] + f.meadow - 1} ${y === f.ground - 1 ? 'grass_block' : 'dirt'}`);
    }
  }
  if (f.built !== 0) world.structureManager.place(f.structure, dim, o);
  // Sofort vergleichen: Einen Tick später arbeitet das Redstone schon.
  const wrong = compare(f, f.built);
  const t = toolsFor(f);
  for (const c of f.fill) for (const i of c.items) t.put([c.x, c.y, c.z], i.item, i.count, i);
  await wait(10);
  // Was laut Plan keinen Halt hat, etwa eine Fackel ohne Wand, ist jetzt abgefallen.
  wrong.push(...compare(f, f.built).filter((now) => now.got === 'air' && !wrong.some((w) => String(w.at) === String(now.at))));
  say({ t: 'placed', place: f.place, wrong: wrong.length, examples: wrong.slice(0, 20) });
  f.containers = findContainers(f);

  const inside = (e) => e.dimension.id === dim.id && ['x', 'y', 'z'].every((axis, i) => e.location[axis] >= o[axis] - 8 && e.location[axis] <= o[axis] + size[i] + 8);
  const died = {};
  world.afterEvents.entityDie.subscribe(({ deadEntity: e, damageSource }) => {
    try { if (inside(e)) addTo(died, `${e.typeId}/${damageSource.cause}`, 1); } catch { /* schon entfernt */ }
  });
  f.start = system.currentTick;
  const sample = (kind) => say({ t: kind, place: f.place, tick: t.tick, items: count(f), ...around(f) });
  let running = true;
  Promise.resolve(job.run?.(t)).catch((error) => fail(f, error)).finally(() => { running = false; });
  if (job.duration) {
    // Auch im Vorlauf und auf langsamen Rechnern oft genug melden, sonst hält der Starter den Server für abgestürzt.
    const runTo = async (end) => {
      while (t.tick < end) {
        await wait(Math.min(2000, end - t.tick));
        sample('sample');
      }
    };
    if (job.warmup) await runTo(job.warmup);
    sample('base');
    await runTo(job.duration);
    if (running) fail(f, new Error('Der Ablauf (run) war am Ende der Messzeit noch nicht fertig'));
  } else {
    while (running && t.tick < 1_000_000) {
      await wait(100);
      if (t.tick % 2000 < 100) sample('sample');
    }
    if (running) fail(f, new Error('Der Ablauf (run) war nach einer Million Ticks noch nicht fertig'));
  }
  for (const run of f.runs) system.clearRun(run);
  const result = { items: count(f), ...around(f), died, fight: f.fight };
  await job.end?.(t, result);
  if (f.tester) t.check('Der Testspieler lebt noch', f.tester.isValid && f.tester.getComponent('minecraft:health').currentValue > 0);
  say({ t: 'end', place: f.place, tick: t.tick, ...result });
}

world.afterEvents.worldLoad.subscribe(() => system.runTimeout(async () => {
  try {
    for (const command of COMMANDS) world.getDimension('overworld').runCommand(command);
    await Promise.all(FARMS.map((f) => runFarm(f).catch((error) => fail(f, error))));
  } catch (error) { fail(undefined, error); }
  say({ t: 'done' });
}, 40));
