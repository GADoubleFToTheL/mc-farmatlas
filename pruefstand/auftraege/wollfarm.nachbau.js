/** Hebt den Schacht aus und baut die Farm komplett von Hand nach. */
export default {
  tempo: 20,
  built: 0,
  meadow: 8,
  async run(t) {
    await t.join([-3, 3, 1]);
    await t.build([
      { clear: [[0, 0, 1], [0, 1, 1], [0, 2, 1], [1, 0, 1], [1, 1, 1], [2, 0, 1], [2, 1, 1], [2, 2, 1], [3, 2, 1], [4, 2, 1]] },
      { item: 'ladder', stand: [0.5, 0, 1.5], aim: [0.5, 0.5, 1], result: [0, 0, 1] },
      { item: 'ladder', stand: [0.5, 0, 1.5], aim: [0.5, 1.5, 1], result: [0, 1, 1] },
      { item: 'ladder', stand: [0.5, 0, 1.5], aim: [0.5, 2.5, 1], result: [0, 2, 1] },
      { item: 'chest', stand: [0.5, 0, 1.5], aim: [1.5, 0, 1.5], result: [1, 0, 1] },
      { item: 'hopper', stand: [3.5, 2, 1.5], aim: [1.94, 0.5, 1.5], result: [2, 0, 1], sneak: true },
      { item: 'rail', stand: [3.5, 2, 1.5], aim: [2.1, 1, 1.5], result: [2, 1, 1], sneak: true },
      { item: 'hopper_minecart', stand: [3.5, 2, 1.5], aim: [2.5, 1.1, 1.5] },
      { item: 'dirt', stand: [4.5, 2, 1.5], aim: [2, 2.5, 1.5], result: [2, 2, 1] },
      { item: 'observer', stand: [4.5, 2, 1.5], aim: [3, 2.5, 1.5], result: [3, 2, 1] },
      { item: 'cobblestone', stand: [5.4, 3, 1.5], aim: [4.6, 2, 1.5], result: [4, 2, 1] },
      { item: 'redstone', stand: [5.5, 3, 1.5], aim: [4.5, 3, 1.5], result: [4, 3, 1] },
      { item: 'dispenser', stand: [1.5, 3, 1.5], aim: [3.5, 3, 1.5], result: [3, 3, 1] },
      { item: 'torch', stand: [5.5, 3, -0.5], aim: [3.5, 3, 0.5], result: [3, 3, 0] },
      { set: 'glass', at: [[1, 3, 1], [1, 4, 1]] },
      { item: 'glass', stand: [3.5, 5, 3.2], aim: [3.5, 4, 1.5], result: [3, 4, 1], sneak: true },
      { set: 'glass', at: [[2, 3, 0], [2, 3, 2], [2, 4, 0], [2, 4, 2]] },
    ]);
    t.check('Die Trichterlore steht auf der Schiene', t.mobs('hopper_minecart', [2, 1, 1]).length === 1);
  },
};
