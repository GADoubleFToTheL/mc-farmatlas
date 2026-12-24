/** Setzt Truhe und Trichter am Rand der Grube. Darüber ist noch nicht gegraben. */
export default {
  tempo: 20,
  built: 6,
  meadow: 8,
  async run(t) {
    await t.join([6, 3, 5]);
    await t.build([
      { clear: [[10, 5, 8], [10, 6, 8], [10, 5, 9], [10, 6, 9]] },
      { clear: [[9, 5, 8], [9, 5, 9], [8, 5, 8]] },
      { item: 'chest', stand: [10.6, 5, 9.5], aim: [9.4, 5, 9.5], result: [9, 5, 9] },
      { item: 'chest', stand: [10.6, 5, 8.5], aim: [9.4, 5, 8.5], result: [9, 5, 8] },
      { item: 'hopper', stand: [6.5, 3, 8.5], aim: [9.06, 5.5, 8.5], result: [8, 5, 8], sneak: true },
      { ignore: [[10, 5, 8], [10, 5, 9]] },
    ]);
  },
};
