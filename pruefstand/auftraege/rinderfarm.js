/** Zehn große Kühe, alle fünf Minuten gefüttert. Gezählt wird ab der zweiten Stunde, wenn die ersten Kälber groß sind. */
export default {
  tempo: 40,
  warmup: 72_000,
  duration: 144_000,
  async run(t) {
    t.command('fill {0,2,7} {1,2,9} glass');
    await t.join([1, 3, 8], { mode: 'Creative' });
    for (let i = 0; i < 10; i++) await t.summon('cow', [3, 3, 7 + (i % 2)], { event: 'minecraft:spawn_adult' });
    await t.use([5, 2, 8]);
    await t.wait(6);
    await t.use([5, 2, 7]);
    for (let tick = 100; tick < 144_000; tick += 6100) {
      await t.until(tick);
      await t.feed('cow', [3, 3, 7], [3, 4, 8], 'wheat');
    }
  },
  end(t) {
    const cows = t.mobs('cow', [3, 3, 7], [3, 4, 8]);
    t.check('In der Zelle stehen genau die zehn großen Kühe', cows.length === 10 && !cows.some((e) => e.hasComponent('minecraft:is_baby')), cows.length);
  },
};
