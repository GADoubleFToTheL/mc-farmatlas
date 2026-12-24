/** Baut die Farm auf der leeren Wiese komplett von Hand nach. */
export default {
  tempo: 20,
  built: 0,
  meadow: 8,
  async run(t) {
    await t.join([-3, 0, 1]);
    await t.build([
      { item: 'chest', stand: [-2, 0, 1.5], aim: [0.5, 0, 1.5], result: [0, 0, 1] },
      { item: 'hopper', stand: [3, 0, 1.5], aim: [1, 0.5, 1.5], result: [1, 0, 1], sneak: true },
      { item: 'cobblestone', stand: [1.5, 0, -2], aim: [1.5, 0, 0.5], result: [1, 0, 0] },
      { item: 'cobblestone', stand: [1.5, 0, 5], aim: [1.5, 0, 2.5], result: [1, 0, 2] },
      { item: 'cobblestone', stand: [2.5, 0, 4], aim: [2.5, 0, 1.5], result: [2, 0, 1] },
      { item: 'cobblestone', stand: [3.5, 0, 4], aim: [3.5, 0, 1.5], result: [3, 0, 1] },
      { item: 'cobblestone', stand: [6.4, 0, 1.5], aim: [4.5, 0, 1.5], result: [4, 0, 1] },
      { item: 'observer', stand: [-0.8, 0, 1.5], aim: [3.5, 1, 1.5], result: [3, 1, 1] },
      { item: 'dispenser', stand: [-0.8, 0, 1.5], aim: [2.5, 1, 1.5], result: [2, 1, 1] },
      { item: 'redstone', stand: [6.4, 0, 1.5], aim: [4.5, 1, 1.5], result: [4, 1, 1] },
      { item: 'cobblestone_slab', stand: [-0.8, 0, 1.5], aim: [1.08, 1, 1.5], result: [1, 1, 1], sneak: true },
      { item: 'glass', stand: [-0.8, 0, 1.5], aim: [0.5, 0.875, 1.5], result: [0, 1, 1], sneak: true },
      { item: 'glass', stand: [1.5, 0, -2], aim: [1.5, 1, 0.5], result: [1, 1, 0] },
      { item: 'glass', stand: [1.5, 0, 5], aim: [1.5, 1, 2.5], result: [1, 1, 2] },
      { item: 'comparator', stand: [0.5, 2, 1.5], aim: [3.5, 2, 1.5], result: [3, 2, 1] },
      { item: 'hopper', stand: [0.5, 2, 1.5], aim: [2.5, 2, 1.5], result: [2, 2, 1], sneak: true },
      { item: 'cobblestone', stand: [0.5, 2, 1.5], aim: [1.5, 1.5, 1.5], result: [1, 2, 1] },
      { item: 'cobblestone', stand: [6.4, 0, 1.5], aim: [4.5, 1.05, 1.5], result: [4, 2, 1] },
      { item: 'dirt', stand: [1.5, 3, 1.5], aim: [2.15, 2.95, 1.5], result: [2, 3, 1], sneak: true },
      { item: 'glass', stand: [4.5, 3, 1.5], aim: [3, 3.5, 1.5], result: [3, 3, 1] },
      { item: 'glass', stand: [2.5, 0, -1.6], aim: [2.5, 3.5, 1], result: [2, 3, 0] },
      { item: 'glass', stand: [2.5, 0, 4.6], aim: [2.5, 3.5, 2], result: [2, 3, 2] },
      { item: 'glass', stand: [0.6, 2, 1.5], aim: [1.5, 3, 1.5], result: [1, 3, 1] },
      { item: 'glass', stand: [2.5, 4, 1.5], aim: [3.5, 4, 1.5], result: [3, 4, 1] },
      { item: 'glass', stand: [2.5, 4, 1.5], aim: [2.5, 4, 0.5], result: [2, 4, 0] },
      { item: 'glass', stand: [2.5, 4, 1.5], aim: [2.5, 4, 2.5], result: [2, 4, 2] },
      { item: 'glass', stand: [2.5, 4, 1.5], aim: [1.5, 4, 1.5], result: [1, 4, 1] },
      { clear: [[2, 3, 1]] },
    ]);
  },
};
