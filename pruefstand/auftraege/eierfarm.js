/** Zwanzig ausgewachsene Hühner im Schacht. Der Testspieler steht acht Blöcke entfernt. */
export default {
  tempo: 40,
  duration: 72_000,
  async run(t) {
    await t.join([1, 1, 8], { mode: 'Creative' });
    await t.summon('chicken', [1, 1, 1], { count: 20, event: 'minecraft:spawn_adult' });
  },
  end(t, { mobs }) {
    t.check('Kein Huhn ist entkommen', mobs['minecraft:chicken'] === 20, mobs['minecraft:chicken']);
  },
};
