/** Mehr Roheisen, als zwei Öfen in einer Stunde schaffen: Das volle Tempo wären 720 Barren. */
export default {
  tempo: 60,
  duration: 72_000,
  run(t) {
    t.put([1, 3, 0], 'raw_iron', 14 * 64);
    t.put([0, 2, 0], 'coal', 2 * 64);
  },
  end(t) {
    const done = t.content([0, 0, 0])['minecraft:iron_ingot'] ?? 0;
    t.check('Mindestens 700 Barren liegen in der Truhe', done >= 700, done);
  },
};
