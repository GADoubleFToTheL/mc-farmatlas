/**
 * Beginnt wie beim Nachbauen mit zwei Kühen und geschlossener Falltür. Sind es vier große, geht sie auf. Von da an
 * füttert der Testspieler alle zwei Minuten vom Zaun aus. Gezählt wird ab der zweiten Stunde, wenn die ersten Kälber groß sind.
 */
export default {
  tempo: 40,
  warmup: 72_000,
  duration: 144_000,
  meadow: 4,
  async run(t) {
    const PASTURE = [[1, 3, 1], [5, 3, 5]];
    const grown = () => t.mobs('cow', ...PASTURE).filter((e) => !e.hasComponent('minecraft:is_baby')).length;
    await t.join([-1, 3, 3], { mode: 'Survival' });
    t.tester.teleport(t.point([0.07, 3, 3.5])); // dicht an den Zaun
    for (const x of [1, 5]) await t.summon('cow', [x, 3, 4], { event: 'minecraft:spawn_adult' });
    while (t.mobs('cow', ...PASTURE).length < 4) {
      await t.feed('cow', ...PASTURE, 'wheat');
      await t.wait(1300);
    }
    while (grown() < 4) await t.wait(200);
    await t.use([3, 2, 3]);
    for (let tick = t.tick; tick < 141_000; tick += 2400) {
      await t.until(tick);
      await t.feed('cow', ...PASTURE, 'wheat');
    }
  },
  end(t) {
    const cows = t.mobs('cow', [1, 3, 1], [5, 3, 5]).filter((e) => !e.hasComponent('minecraft:is_baby'));
    t.check('Mindestens vier große Kühe stehen auf der Weide', cows.length >= 4, cows.length);
    const outside = t.mobs('cow').map((e) => t.toPlan(e.location)).filter(([x, , z]) => x < 0.5 || x > 6.5 || z < 0.5 || z > 6.5);
    t.check('Keine Kuh ist ausgebrochen', outside.length === 0, outside);
  },
};
