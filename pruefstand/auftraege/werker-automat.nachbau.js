/** Baut die Farm auf dem fertigen Boden komplett von Hand nach. */
export default {
  tempo: 20,
  built: 1,
  meadow: 8,
  async run(t) {
    await t.join([-4, 1, 1]);
    await t.build([
      { set: 'stone', at: [[2, 1, 1], [1, 1, 2], [2, 1, 2], [3, 1, 2], [1, 1, 3]] },
      { item: 'redstone', stand: [1.5, 3, -1.5], aim: [1.5, 1, 0.5], result: [1, 1, 0] },
      { item: 'redstone', stand: [2.5, 3, -1.5], aim: [2.5, 1, 0.5], result: [2, 1, 0] },
      { item: 'redstone', stand: [3.5, 3, -1.5], aim: [3.5, 1, 0.5], result: [3, 1, 0] },
      { item: 'redstone', stand: [1.5, 3, 2.5], aim: [1.5, 1, 1.5], result: [1, 1, 1] },
      { item: 'redstone', stand: [3.5, 3, 2.5], aim: [3.5, 1, 1.5], result: [3, 1, 1] },
      { item: 'crafter', stand: [1.5, 1, 5.6], aim: [1.5, 2, 2.6], result: [1, 2, 2] },
      { item: 'chest', stand: [1.5, 1, 6.5], aim: [1.5, 2, 3.6], result: [1, 2, 3] },
      { item: 'comparator', stand: [1.5, 3, 2.5], aim: [2.5, 2, 2.5], result: [2, 2, 2], clicks: 1 },
      { item: 'redstone', stand: [5.5, 1, 2.5], aim: [3.5, 2, 2.5], result: [3, 2, 2] },
      { item: 'stone', stand: [2.5, 1, -1.5], aim: [2.5, 2, 1.5], result: [2, 2, 1] },
      { item: 'hopper', stand: [2.5, 1, -2], aim: [2.5, 2.5, 1], result: [2, 2, 0], sneak: true },
      { clear: [[2, 2, 1]] },
      { item: 'comparator', stand: [2.5, 3, 0.5], aim: [2.5, 2, 1.5], result: [2, 2, 1] },
      { item: 'hopper', stand: [-3, 1, 2.5], aim: [1, 2.5, 2.5], result: [0, 2, 2], sneak: true },
      { item: 'chest', stand: [1.5, 3, 2.5], aim: [0.5, 3, 2.5], result: [0, 3, 2], sneak: true },
    ]);
  },
};
