/** Vierzig ausgewachsene Hühner. Gezählt wird ab der 20. Minute, wenn die ersten Küken groß sind. */
export default {
  tempo: 40,
  warmup: 24_000,
  duration: 96_000,
  async run(t) {
    await t.join([-6, 0, 1], { mode: 'Creative' });
    await t.summon('chicken', [2, 3, 1], { count: 40, event: 'minecraft:spawn_adult' });
  },
  end(t) {
    const hens = t.mobs('chicken').filter((e) => !e.hasComponent('minecraft:is_baby') && t.toPlan(e.location)[1] > 2.5);
    t.check('Oben sind noch alle vierzig Hühner', hens.length === 40, hens.length);
  },
};
