/** Neun Bienen unter dem Glasdach, drei Spieltage mit Tag und Nacht. */
export default {
  tempo: 40,
  duration: 72_000,
  meadow: 4,
  commands: ['gamerule dodaylightcycle true', 'time set day'],
  async run(t) {
    await t.join([2, 2, 12], { mode: 'Creative' });
    await t.summon('bee', [2, 2, 3], { count: 9, pause: 10 });
  },
  end(t, { died }) {
    t.check('Keine Biene ist gestorben', !Object.keys(died).some((key) => key.startsWith('minecraft:bee')), died);
  },
};
