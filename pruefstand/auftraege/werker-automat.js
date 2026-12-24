/** Aus 576 Eisenklumpen müssen genau 64 Barren werden. */
export default {
  tempo: 60,
  async run(t) {
    t.put([0, 3, 2], 'iron_nugget', 9 * 64);
    await t.until(12_000);
    const { 'minecraft:iron_ingot': bars = 0, 'minecraft:iron_nugget': nuggets = 0 } = t.count();
    t.check('64 Barren, kein Klumpen übrig', bars === 64 && nuggets === 0, `${bars} Barren, ${nuggets} Klumpen`);
  },
};
