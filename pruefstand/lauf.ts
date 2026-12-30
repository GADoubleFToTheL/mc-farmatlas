/**
 * npm run pruefstand -- <auftrag> [Optionen]
 *
 * Baut eine Farm auf dem offiziellen Bedrock-Server auf, lässt sie im Zeitraffer laufen und zählt, was herauskommt.
 * Der Server gehört nicht zum Projekt. Wie man ihn holt und wie ein Auftrag aussieht, steht in pruefstand/README.md.
 */
import { spawn } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { javaToBedrock } from '../src/lib/bedrock';
import { exportMcstructure } from '../src/lib/exporters/mcstructure';
import { displayName } from '../src/lib/names';
import { nbt, writeNbt } from '../src/lib/nbt';
import { groundPlate } from '../src/lib/scenery';
import { validateFarm, type Farm } from '../src/lib/schema';
import { blockIndex, structureFromBlueprint, type Structure } from '../src/lib/structure';
import { orientStructure } from '../src/lib/transform';
import { compareVersions, isValidVersion } from '../src/lib/version';
import type { BlockInfo } from './pack/scripts/plan.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const JOBS = join(HERE, 'auftraege');
const SERVERS = join(HERE, 'server');
const RESULTS = join(HERE, 'ergebnisse');
const FARMS = fileURLToPath(new URL('../data/farms/', import.meta.url));
const HOUR = 72_000;
const PACK_ID = '7a0f6c1e-54c1-4c0a-9d0e-1f7a3f2b9a10';
/** Fester Startwert: So ist das Gelände im Nether bei jedem Lauf und auf jeder Version dasselbe. */
const SEED = 3088857522564869667n;
/** Meldet sich der Server so lange nicht, hängt er. */
const SILENCE_MS = 3 * 60_000;

const HELP = `
Aufruf:
  npm run pruefstand -- <auftrag> [Optionen]

  <auftrag>            Name einer Datei aus pruefstand/auftraege/ ohne .js, meist die id der Farm

Optional:
  --server <version>   Ordner unter pruefstand/server/, z. B. 26.71 (Standard: der neueste)
  --ort <nummer>       nur an diesem Ort messen, das geht schneller
  --hilfe              diese Übersicht
`;

/** Bedienfehler mit verständlichem Text – ohne Stapelausgabe. */
class UserError extends Error {}

const place = z.strictObject({
  x: z.number().int(),
  y: z.number().int(),
  z: z.number().int(),
  rot: z.number().int().min(0).max(3).default(0),
  mirror: z.boolean().default(false),
});
const flow = z.custom<(...args: never[]) => unknown>((value) => typeof value === 'function').optional();

export const jobSchema = z.strictObject({
  /** So viel schneller läuft die Uhr des Servers. Über 60 fallen Ticks aus, mit Mobs schon über 40. */
  tempo: z.number().min(1).max(60),
  /** Messzeit in Ticks (72.000 = eine Spielstunde). Ohne Angabe endet der Lauf mit dem Ablauf `run`. */
  duration: z.number().int().positive().optional(),
  /** So viele Ticks läuft die Farm, bevor gezählt wird. */
  warmup: z.number().int().positive().optional(),
  commands: z.array(z.string()).default([]),
  /** Breite der Wiese rund um die Farm. Ohne Angabe steht sie in der Luft. */
  meadow: z.number().int().positive().optional(),
  /** So viele Ebenen stehen beim Nachbauen schon, 0 = nur die Wiese. Ohne Angabe steht die ganze Farm. */
  built: z.number().int().min(0).optional(),
  places: z.array(place).min(1).optional(),
  /** Ohne Angabe die Dimension der Farm. */
  dimension: z.enum(['overworld', 'nether', 'the_end']).optional(),
  run: flow,
  end: flow,
}).refine((job) => (job.warmup ?? 0) < (job.duration ?? Infinity), 'warmup muss kürzer sein als duration: Der Vorlauf zählt zur Laufzeit mit.');
export type Place = z.infer<typeof place>;

/** Vier Orte mit anderen Koordinaten, Höhen und Ausrichtungen: Bedrock rundet Positionen je nach Ort anders. */
export const PLACES: readonly Place[] = [
  { x: 14, y: 80, z: -18, rot: 0, mirror: false },
  { x: -407, y: 79, z: 207, rot: 1, mirror: true },
  { x: 813, y: 82, z: 133, rot: 2, mirror: false },
  { x: -641, y: 81, z: -411, rot: 3, mirror: true },
];

/** Ruhige Welt als Ausgangslage; die Befehle des Auftrags kommen danach und dürfen das ändern. */
const CALM = ['dodaylightcycle', 'domobspawning', 'doweathercycle', 'doinsomnia', 'sendcommandfeedback'].map((rule) => `gamerule ${rule} false`);

/** Einstellungsdatei einer leeren Welt mit eingeschalteter Test-Schnittstelle. */
export function levelDat(): Uint8Array {
  const layers = { biome_id: 1, block_layers: [{ block_name: 'minecraft:air', count: 1 }], encoding_version: 6, structure_options: null, world_version: 'version.post_1_18' };
  const body = writeNbt(nbt.compound({
    LevelName: nbt.string('pruefstand'), Generator: nbt.int(2), FlatWorldLayers: nbt.string(JSON.stringify(layers)), RandomSeed: nbt.long(SEED), StorageVersion: nbt.int(10),
    SpawnX: nbt.int(0), SpawnY: nbt.int(100), SpawnZ: nbt.int(0), GameType: nbt.int(0), Difficulty: nbt.int(2), commandsEnabled: nbt.byte(1), cheatsEnabled: nbt.byte(1),
    experiments: nbt.compound({ gametest: nbt.byte(1), experiments_ever_used: nbt.byte(1), saved_with_toggled_experiments: nbt.byte(1) }),
  }), { littleEndian: true });
  const file = Buffer.alloc(8 + body.length);
  file.writeInt32LE(10, 0);
  file.writeInt32LE(body.length, 4);
  file.set(body, 8);
  return file;
}

/** Farm mit gewachsenem Boden: Freie Felder unter der Oberfläche, die bis zum Rand reichen, hebt niemand aus. */
export function withSoil(s: Structure): Structure {
  const palette = [...s.palette, { id: 'minecraft:dirt', props: {} }, { id: 'minecraft:grass_block', props: {} }];
  const blocks = Uint16Array.from(s.blocks);
  const ground = s.ground ?? 0;
  for (let y = 0; y < ground; y++) {
    const { structure: plate, margin } = groundPlate({ ...s, ground: y + 1 }, 'overworld');
    for (let z = 0; z < s.size.z; z++) {
      for (let x = 0; x < s.size.x; x++) {
        const i = blockIndex(s.size, x, y, z);
        if (blocks[i] === 0 && plate.blocks[blockIndex(plate.size, x + margin, 0, z + margin)] !== 0) blocks[i] = palette.length - (y === ground - 1 ? 1 : 2);
      }
    }
  }
  return { ...s, palette, blocks };
}

/** Nur die untersten Ebenen eines Bauplans. */
const lowest = (s: Structure, layers: number): Structure => ({ ...s, size: { ...s.size, y: layers }, blocks: s.blocks.slice(0, s.size.x * layers * s.size.z) });

function bedrockBlock(state: Structure['palette'][number]): BlockInfo {
  const { name, states, waterlogged } = javaToBedrock(state);
  return {
    name: name.replace('minecraft:', ''),
    states: Object.fromEntries(Object.entries(states).map(([key, s]) => [key, s.type === 'byte' ? s.value === 1 : s.value])),
    // Seetang und Seegras stehen immer im Wasser, das ergänzt das Spiel beim Setzen selbst.
    water: waterlogged || /kelp|seagrass/.test(name),
  };
}

type Counts = Record<string, number>;
interface Snapshot { place: number; tick: number; items: Counts; floor: Counts; mobs: Counts }
export type Message =
  | { t: 'placed'; place: number; wrong: number; examples: unknown[] }
  | ({ t: 'base' } & Snapshot)
  | ({ t: 'sample' } & Snapshot)
  | ({ t: 'end'; died: Counts; fight?: { hits: number; pushed: number; lowestHealth: number } } & Snapshot)
  | { t: 'check'; place: number; ok: boolean; text: string; value?: unknown }
  | { t: 'log'; place: number; tick: number; value: unknown }
  | { t: 'error'; place?: number; text: string }
  | { t: 'done' };

/** Diese Prüfung macht main.js in jedem Lauf. Über die Farm sagt sie nichts. */
const STILL_ALIVE = 'Der Testspieler lebt noch';
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
const amount = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: n < 20 ? 1 : 0 });
const list = (items: Counts) => Object.entries(items).map(([id, n]) => `${amount(n)} ${displayName(id)}`).join(', ') || 'nichts';

/** Wertet die Meldungen aus: Ertrag je Stunde und Ort, Vergleich mit dem Katalog, Gründe fürs Durchfallen. */
export function evaluate(messages: Message[], places: number[], measured: ReadonlyArray<{ item: string; perHour: number }>): { lines: string[]; problems: string[] } {
  const lines: string[] = [];
  const problems: string[] = [];
  const results: Array<{ nr: number; hours: number; gained: Counts }> = [];
  for (const nr of places) {
    const own = messages.filter((m) => 'place' in m && m.place === nr);
    const placed = own.find((m) => m.t === 'placed');
    const base = own.find((m) => m.t === 'base');
    const end = own.find((m) => m.t === 'end');
    if (!placed || !end) {
      problems.push(`Ort ${nr} hat kein Ergebnis geliefert`);
      continue;
    }
    if (placed.wrong > 0) problems.push(`Ort ${nr}: ${placed.wrong} Blöcke kamen anders an als geplant, zum Beispiel ${JSON.stringify(placed.examples[0])}`);
    const gained: Counts = {};
    for (const [id, n] of Object.entries(end.items)) {
      const made = n - (base?.items[id] ?? 0);
      if (made > 0) gained[id] = made;
    }
    if (base) results.push({ nr, hours: (end.tick - base.tick) / HOUR, gained });
    lines.push(`Ort ${nr}: ${list(gained)}${Object.keys(end.floor).length > 0 ? ` – am Boden: ${list(end.floor)}` : ''}`);
    if (end.fight) lines.push(`       Testspieler: ${end.fight.hits} Treffer, wenigste Leben ${end.fight.lowestHealth} von 20${end.fight.pushed ? `, ${end.fight.pushed}-mal vom Platz gestoßen` : ''}`);
  }
  if (results.length > 0) {
    const hours = results.reduce((sum, r) => sum + r.hours, 0);
    lines.push('', 'Mittel pro Spielstunde und Farm:');
    const rates = [...new Set([...measured.map((m) => m.item), ...results.flatMap((r) => Object.keys(r.gained))])].map((id) => {
      const values = results.map((r) => (r.gained[id] ?? 0) / r.hours);
      return { id, values, now: mean(values) };
    });
    for (const { id, values, now } of rates.sort((a, b) => b.now - a.now)) {
      const known = measured.find((m) => m.item === id)?.perHour;
      lines.push(`  ${displayName(id)}: ${amount(now)} (${values.map(amount).join(' / ')})${known === undefined ? '' : `, im Katalog ${amount(known)}`}`);
      if (known === undefined) continue;
      // Die Wurzel lässt Platz für den Zufall bei kleinen Mengen.
      if (now * hours < known * hours * 0.75 - Math.sqrt(known * hours)) {
        problems.push(`${displayName(id)}: nur ${amount(now)} pro Stunde statt ${amount(known)}`);
        continue;
      }
      // Ein einzelner Ort darf stärker schwanken, aber nicht ausfallen.
      for (const [i, r] of results.entries()) {
        const expected = known * r.hours;
        if ((r.gained[id] ?? 0) < expected * 0.6 - Math.sqrt(expected)) problems.push(`Ort ${r.nr}: ${displayName(id)} nur ${amount(values[i]!)} pro Stunde statt ${amount(known)}`);
      }
    }
  }
  // Eine neue Farm hat noch keine Werte im Katalog. Liefert sie nichts oder nur an manchen Orten, muss das trotzdem auffallen.
  if (measured.length === 0) {
    const idle = results.filter((r) => Object.keys(r.gained).length === 0);
    const checked = messages.some((m) => m.t === 'check' && m.text !== STILL_ALIVE);
    if (idle.length < results.length) problems.push(...idle.map((r) => `Ort ${r.nr}: kein Ertrag, an anderen Orten schon`));
    else if (!checked) problems.push('Nichts gemessen: kein Ertrag und keine Prüfung');
  }
  for (const m of messages) {
    if (m.t === 'error') problems.push(`${m.place ? `Ort ${m.place}: ` : ''}${m.text.trim()}`);
    if (m.t !== 'check') continue;
    const value = typeof m.value === 'string' ? m.value : JSON.stringify(m.value ?? []);
    lines.push(`${m.ok ? '✓' : '✗'} Ort ${m.place}: ${m.text}${value === '[]' ? '' : ` (${value})`}`);
    if (!m.ok) problems.push(`Ort ${m.place}: „${m.text}“ stimmt nicht`);
  }
  return { lines, problems };
}

function findServer(wanted: string | undefined): { version: string; dir: string } {
  const installed = existsSync(SERVERS) ? readdirSync(SERVERS).filter((v) => isValidVersion(v) && existsSync(join(SERVERS, v, 'bedrock_server'))) : [];
  const version = wanted ?? installed.sort(compareVersions).at(-1);
  if (!version || !installed.includes(version)) {
    throw new UserError(`${wanted ? `Der Server ${wanted} fehlt` : 'Es ist noch kein Server da'} (gesucht in ${SERVERS}).\nWie du ihn holst, steht in pruefstand/README.md.`);
  }
  return { version, dir: join(SERVERS, version) };
}

/** Der Zeitraffer kommt aus der Bibliothek libfaketime, die dem Server eine schnellere Uhr vorspielt. */
function fasterClock(tempo: number): Record<string, string> {
  if (tempo === 1) return {};
  const lib = ['/usr/lib/x86_64-linux-gnu/faketime', '/usr/lib/faketime', '/usr/lib64/faketime', '/usr/local/lib/faketime'].map((dir) => join(dir, 'libfaketimeMT.so.1')).find((path) => existsSync(path));
  if (!lib) throw new UserError('Für den Zeitraffer fehlt libfaketime. Unter Ubuntu und Debian: sudo apt install faketime');
  return { LD_PRELOAD: lib, FAKETIME: `+0 x${tempo}`, FAKETIME_NO_CACHE: '1' };
}

export async function loadJob(name: string): Promise<z.output<typeof jobSchema>> {
  const file = join(JOBS, `${name}.js`);
  if (!existsSync(file)) throw new UserError(`Den Auftrag ${file} gibt es nicht.`);
  const module: { default?: unknown } = await import(pathToFileURL(file).href);
  const job = jobSchema.safeParse(module.default);
  if (!job.success) throw new UserError(`Der Auftrag ${name} ist ungültig:\n${z.prettifyError(job.error)}`);
  return job.data;
}

function loadFarm(id: string): Farm {
  const file = join(FARMS, `${id}.json`);
  if (!existsSync(file)) throw new UserError(`Die Farm ${file} gibt es nicht.`);
  const result = validateFarm(JSON.parse(readFileSync(file, 'utf8')));
  if (!result.ok) throw new UserError(`Die Farm ${id} ist ungültig:\n${result.problems.map((p) => `  ${p.path}: ${p.message}`).join('\n')}`);
  return result.farm;
}

/** Legt einen Server-Ordner mit leerer Welt und unserem Verhaltenspaket an. Die Dateien des Servers werden nur verlinkt. */
function prepare(dir: string, server: string, port: number, files: Record<string, string | Uint8Array>): void {
  const world = join(dir, 'worlds/pruefstand');
  const pack = join(dir, 'development_behavior_packs/pruefstand');
  mkdirSync(world, { recursive: true });
  for (const name of ['behavior_packs', 'resource_packs', 'definitions', 'data']) if (existsSync(join(server, name))) symlinkSync(join(server, name), join(dir, name));
  cpSync(join(server, 'config'), join(dir, 'config'), { recursive: true });
  for (const name of ['permissions.json', 'packetlimitconfig.json', 'profanity_filter.wlist']) if (existsSync(join(server, name))) copyFileSync(join(server, name), join(dir, name));
  writeFileSync(join(world, 'level.dat'), levelDat());
  writeFileSync(join(world, 'world_behavior_packs.json'), JSON.stringify([{ pack_id: PACK_ID, version: [1, 0, 0] }]));
  cpSync(join(HERE, 'pack'), pack, { recursive: true });
  mkdirSync(join(pack, 'structures/farm'), { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(pack, name), content);

  let properties = readFileSync(join(server, 'server.properties'), 'utf8');
  const settings = {
    'level-name': 'pruefstand', 'server-port': port, 'server-portv6': port + 1, 'enable-lan-visibility': false,
    // Niemand soll dazukommen: Die Gästeliste ist an und leer. Testspieler betrifft das nicht.
    'allow-list': true, 'online-mode': true,
    'allow-cheats': true, difficulty: 'normal', 'tick-distance': 4, 'max-threads': 2, 'player-idle-timeout': 0,
    // Der Wachhund des Servers misst mit der schnelleren Uhr und hielte jede kleine Pause für einen Absturz. Hängt wirklich
    // etwas, greift SILENCE_MS.
    'script-watchdog-enable': false,
    'content-log-console-output-enabled': true, 'persistent-ticking-area-max-count': 200, 'persistent-ticking-area-max-chunks': 4000,
  };
  for (const [key, value] of Object.entries(settings)) {
    const line = new RegExp(`^${key}=.*$`, 'm');
    properties = line.test(properties) ? properties.replace(line, `${key}=${value}`) : `${properties}\n${key}=${value}\n`;
  }
  writeFileSync(join(dir, 'server.properties'), properties);
  writeFileSync(join(dir, 'allowlist.json'), '[]');
}

/** Startet den Server, sammelt die Meldungen aus dem Spiel und beendet ihn wieder. */
function play(dir: string, server: string, env: Record<string, string>, onMessage: (m: Message) => void): Promise<{ messages: Message[]; log: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(join(server, 'bedrock_server'), [], { cwd: dir, env: { ...process.env, LD_LIBRARY_PATH: server, ...env } });
    const messages: Message[] = [];
    const parts = new Map<string, string[]>();
    let log = '';
    let rest = '';
    let stopping = false;
    const stop = () => {
      if (stopping) return;
      stopping = true;
      child.stdin.write('stop\n');
      setTimeout(() => child.kill('SIGKILL'), 10_000).unref();
    };
    const silence = setTimeout(() => {
      messages.push({ t: 'error', text: 'Der Server hat sich drei Minuten lang nicht gemeldet und wurde beendet.' });
      stop();
    }, SILENCE_MS);
    const read = (data: Buffer) => {
      const text = data.toString('utf8');
      log += text;
      const rows = (rest + text).split('\n');
      rest = rows.pop() ?? '';
      for (const row of rows) {
        // Fehler, die kein Auftrag abgefangen hat, meldet nur der Server selbst.
        const lost = / ERROR\] \[Scripting\] (.*)$/.exec(row)?.[1];
        if (lost && !messages.some((x) => x.t === 'error' && x.text === lost)) messages.push({ t: 'error', text: lost });
        const m = /@@([a-z0-9]+)\|(\d+)\|(\d+)\|(.*)$/.exec(row);
        if (!m) continue;
        const got = parts.get(m[1]!) ?? [];
        got[Number(m[2])] = m[4]!;
        parts.set(m[1]!, got);
        if (got.filter((part) => part !== undefined).length < Number(m[3])) continue;
        parts.delete(m[1]!);
        const message = JSON.parse(got.join('')) as Message;
        silence.refresh();
        messages.push(message);
        onMessage(message);
        if (message.t === 'done') stop();
      }
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    // Mit `once` bräche ein zweites Signal, etwa beim Schließen des Fensters, das Aufräumen ab.
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => { child.kill('SIGKILL'); reject(new UserError('Abgebrochen.')); });
    child.on('error', reject);
    child.on('exit', () => {
      clearTimeout(silence);
      if (!stopping) messages.push({ t: 'error', text: `Der Server hat sich selbst beendet:\n${log.trim().split('\n').slice(-8).join('\n')}` });
      resolve({ messages, log });
    });
  });
}

function readOptions() {
  try {
    return parseArgs({ allowPositionals: true, options: { server: { type: 'string' }, ort: { type: 'string' }, hilfe: { type: 'boolean' } } });
  } catch (error) {
    throw new UserError(`Eine Option stimmt nicht: ${error instanceof Error ? error.message : error}\n${HELP}`);
  }
}

async function main(): Promise<number> {
  const { values, positionals } = readOptions();
  const [name] = positionals;
  if (values.hilfe || !name) {
    console.log(HELP);
    return name || values.hilfe ? 0 : 1;
  }
  const job = await loadJob(name);
  const farm = loadFarm(name.split('.')[0]!);
  if (!farm.blueprint) throw new UserError(`${farm.name} hat keinen Bauplan.`);
  const server = findServer(values.server);
  const clock = fasterClock(job.tempo);

  const plan = structureFromBlueprint(farm.blueprint);
  const ground = plan.ground ?? 0;
  const farms = (job.places ?? PLACES).flatMap((p, i) => {
    const nr = i + 1;
    if (values.ort && Number(values.ort) !== nr) return [];
    const { structure } = orientStructure(job.meadow ? withSoil(plan) : plan, { x: 0, y: 0, z: 0 }, p);
    return [{ nr, p, structure }];
  });
  if (farms.length === 0) throw new UserError(`Einen Ort ${values.ort} hat dieser Auftrag nicht.`);
  const dimension = job.dimension ?? { overworld: 'overworld', nether: 'nether', end: 'the_end' }[farm.requirements.dimension[0]!];
  // Statt einer Item-ID darf im Bauplan auch Text stehen, etwa „Stock (umbenannt)“.
  const unknown = new Set((plan.containers ?? []).flatMap((c) => c.items.map((i) => i.item)).filter((item) => !item.includes(':')));
  if (unknown.size > 0) console.log(`Hinweis: ${[...unknown].join(', ')} legt der Starter nicht in die Behälter, das muss der Auftrag tun.`);
  const fill = job.built !== undefined ? [] : (plan.containers ?? []).map((c) => ({ ...c, items: c.items.filter((i) => !unknown.has(i.item)) }));
  const data = farms.map(({ nr, p, structure: s }) => ({
    place: nr, dimension, structure: `farm:ort${nr}`, origin: { x: p.x, y: p.y, z: p.z }, rot: p.rot, mirror: p.mirror,
    planSize: [plan.size.x, plan.size.y, plan.size.z], size: [s.size.x, s.size.y, s.size.z], ground, meadow: job.meadow, built: job.built, fill,
    palette: s.palette.map((state, i) => (i === 0 ? null : bedrockBlock(state))), blocks: Array.from(s.blocks),
  }));

  console.log(`${farm.name} auf Bedrock ${server.version}, ${job.tempo}-fache Zeit`);
  for (const { nr, p } of farms) console.log(`Ort ${nr}: ${p.x}/${p.y}/${p.z}${p.mirror ? ', gespiegelt' : ''}${p.rot ? `, ${p.rot * 90}° gedreht` : ''}`);
  const dir = mkdtempSync(join(tmpdir(), 'pruefstand-'));
  const started = Date.now();
  try {
    prepare(dir, server.dir, 20_000 + Math.floor(Math.random() * 20_000), {
      'scripts/data.js': `export const COMMANDS = ${JSON.stringify([...CALM, 'time set noon', ...job.commands])};\nexport const FARMS = ${JSON.stringify(data)};\n`,
      'scripts/job.js': readFileSync(join(JOBS, `${name}.js`)),
      ...Object.fromEntries(farms.map(({ nr, structure: s }) => [`structures/farm/ort${nr}.mcstructure`, exportMcstructure(lowest(s, job.built || s.size.y), { bedrockVersion: server.version }).bytes])),
    });
    let shown = 0;
    const { messages, log } = await play(dir, server.dir, clock, (m) => {
      if (m.t === 'log') console.log(`  [Ort ${m.place}, Tick ${m.tick}] ${typeof m.value === 'string' ? m.value : JSON.stringify(m.value)}`);
      const percent = m.t === 'sample' && job.duration ? Math.floor((m.tick / job.duration) * 4) * 25 : 0;
      if (percent > shown) console.log(`  ${(shown = percent)} % nach ${amount((Date.now() - started) / 60_000)} Minuten`);
    });
    const { lines, problems } = evaluate(messages, farms.map((f) => f.nr), job.duration ? farm.test?.measured ?? [] : []);
    console.log(`\n${lines.join('\n')}\n`);
    for (const p of problems) console.log(`! ${p}`);
    console.log(problems.length === 0 ? 'Bestanden.' : 'NICHT bestanden.');
    mkdirSync(RESULTS, { recursive: true });
    // Ein Lauf an nur einem Ort soll das Ergebnis aller Orte nicht überschreiben.
    const result = join(RESULTS, `${name}-${server.version}${values.ort ? `-ort${values.ort}` : ''}`);
    writeFileSync(`${result}.json`, JSON.stringify({ farm: farm.id, server: server.version, date: new Date().toISOString(), passed: problems.length === 0, problems, lines, places: farms.map(({ p }) => p), messages }, null, 1));
    writeFileSync(`${result}.log`, log);
    console.log(`Einzelheiten: ${result}.json (und .log)`);
    return problems.length === 0 ? 0 : 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().then((code) => process.exit(code), (error: unknown) => {
    console.error(error instanceof UserError ? error.message : error);
    process.exit(2);
  });
}
