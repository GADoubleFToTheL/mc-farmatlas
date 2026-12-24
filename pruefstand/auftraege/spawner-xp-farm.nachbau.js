/** Prüft in der fertigen Farm die beiden Trichter unter der Zelle, die man nur schleichend setzen kann. */
export default {
  tempo: 20,
  async run(t) {
    await t.join([2, 1, 4]);
    await t.build([
      { set: 'cobblestone', at: [[5, 0, 4], [6, 0, 4]] },
      { clear: [[5, 2, 4], [5, 1, 4], [6, 1, 4], [5, 0, 4]] },
      { item: 'hopper', stand: [6.4, 1, 4.5], aim: [4.93, 0.5, 4.5], result: [5, 0, 4], sneak: true },
      { clear: [[6, 0, 4]] },
      { item: 'hopper', stand: [6.28, 1, 4.5], aim: [6, 0.8, 4.5], result: [6, 0, 4], sneak: true },
      { ignore: [[5, 1, 4], [5, 2, 4], [6, 1, 4]] },
    ]);
  },
};
