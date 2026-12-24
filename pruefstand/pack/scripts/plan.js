/**
 * Rechnen mit Plan-Koordinaten. Aufträge nennen Orte so, wie sie im Bauplan stehen; gedreht und
 * gespiegelt wird nur hier. Ohne Spiel-Schnittstelle, damit `npm test` es prüfen kann.
 */

/**
 * Eine Farm am Teststandort: erst gespiegelt, dann im Uhrzeigersinn gedreht (wie in der App).
 * @typedef {{ origin: { x: number, y: number, z: number }, rot: number, mirror: boolean, planSize: number[] }} Placed
 */

/**
 * Genauer Ort im Plan → Ort in der Welt. Ganze Zahlen sind Blockkanten, x + 0,5 ist eine Blockmitte.
 * @param {Placed} f
 * @param {number[]} q
 */
export function toWorld(f, q) {
  const [w, , d] = f.planSize;
  const x = f.mirror ? w - q[0] : q[0];
  const z = q[2];
  const [a, b] = [[x, z], [d - z, x], [w - x, d - z], [z, w - x]][f.rot];
  return { x: f.origin.x + a, y: f.origin.y + q[1], z: f.origin.z + b };
}

/**
 * Block im Plan → Block in der Welt.
 * @param {Placed} f
 * @param {number[]} q
 */
export function blockToWorld(f, q) {
  const p = toWorld(f, [q[0] + 0.5, q[1], q[2] + 0.5]);
  return { x: Math.floor(p.x), y: p.y, z: Math.floor(p.z) };
}

/**
 * Ort in der Welt → genauer Ort im Plan (Gegenstück zu toWorld).
 * @param {Placed} f
 * @param {{ x: number, y: number, z: number }} p
 */
export function toPlan(f, p) {
  const [w, , d] = f.planSize;
  const a = p.x - f.origin.x;
  const b = p.z - f.origin.z;
  const [x, z] = [[a, b], [b, d - a], [w - a, d - b], [w - b, a]][f.rot];
  return [f.mirror ? w - x : x, p.y - f.origin.y, z];
}

/**
 * Seite eines Blocks im Plan ("north") → Seite in der Welt, so geschrieben, wie das Spiel sie erwartet ("North").
 * @param {Placed} f
 * @param {string} face
 */
export function turnFace(f, face) {
  const sides = ['north', 'east', 'south', 'west'];
  let i = sides.indexOf(face);
  if (i >= 0) {
    if (f.mirror && i % 2 === 1) i = 4 - i;
    i = (i + f.rot) % 4;
  }
  const name = i >= 0 ? sides[i] : face;
  return name[0].toUpperCase() + name.slice(1);
}

/**
 * @typedef {{ name: string, states: Record<string, string | number | boolean>, water: boolean }} BlockInfo
 */

/** @param {BlockInfo} b */
export function blockText(b) {
  const states = Object.keys(b.states).sort().map((key) => `${key}=${b.states[key]}`).join(',');
  return b.name + (states && `[${states}]`) + (b.water ? '+Wasser' : '');
}

/** Zustände, die sich von selbst ändern: Strom, Wachstum, feuchter Acker, Honig. */
const CHANGING = ['redstone_signal', 'powered_bit', 'output_lit_bit', 'triggered_bit', 'age', 'growth', 'kelp_age', 'moisturized_amount', 'honey_level'];

/**
 * Blockname ohne das, was sich von selbst ändert: Strom, fließendes Wasser und Gras, das zu Erde wird oder nachwächst.
 * Ein ausgefahrener Kolbenarm gilt als Luft, denn so steht er im Plan.
 * @param {string} name
 */
export const atRest = (name) => name
  .replace(/^flowing_|^(un)?powered_(?=repeater|comparator)|^(un)?lit_(?=redstone|furnace|blast_furnace|smoker)/, '')
  .replace(/^grass_block$/, 'dirt')
  .replace(/^(sticky_)?piston_arm_collision$/, 'air');

/**
 * Entspricht der Block in der Welt dem Soll? Was sich von selbst ändert, zählt nicht, und Zustände, die im Plan
 * nicht stehen (etwa Zaun-Verbindungen), auch nicht.
 * @param {BlockInfo} want
 * @param {BlockInfo} got
 */
export function sameBlock(want, got) {
  return atRest(want.name) === atRest(got.name) && want.water === got.water
    && Object.entries(want.states).every(([key, value]) => CHANGING.includes(key) || got.states[key] === value);
}
