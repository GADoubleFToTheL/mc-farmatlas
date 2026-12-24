/** Baut Truhen und Golem auf dem fertigen Boden von Hand nach. */
export default {
  tempo: 20,
  built: 1,
  meadow: 8,
  async run(t) {
    await t.join([3, 1, 2]);
    await t.build([
      { set: 'spruce_log', at: [[0, 1, 0], [0, 1, 4], [3, 1, 0], [3, 1, 4], [6, 1, 0], [6, 1, 4], [0, 2, 0], [0, 2, 4], [3, 2, 0], [3, 2, 4], [6, 2, 0], [6, 2, 4]] },
      { set: 'glass', at: [[0, 1, 1], [0, 1, 3], [6, 1, 1], [6, 1, 3], [0, 2, 1], [0, 2, 3], [6, 2, 1], [6, 2, 3]] },
      { item: 'chest', stand: [1.5, 1, 2.5], aim: [1.5, 1, 0.5], result: [1, 1, 0] },
      { item: 'chest', stand: [2.5, 1, 2.5], aim: [2.5, 1, 0.5], result: [2, 1, 0] },
      { item: 'chest', stand: [4.5, 1, 2.5], aim: [4.5, 1, 0.5], result: [4, 1, 0] },
      { item: 'chest', stand: [5.5, 1, 2.5], aim: [5.5, 1, 0.5], result: [5, 1, 0] },
      { item: 'chest', stand: [2, 1, 3.2], aim: [1, 2.5, 0.5], result: [1, 2, 0] },
      { item: 'chest', stand: [2, 1, 3.2], aim: [3, 2.5, 0.5], result: [2, 2, 0] },
      { item: 'chest', stand: [5, 1, 3.2], aim: [4, 2.5, 0.5], result: [4, 2, 0] },
      { item: 'chest', stand: [5, 1, 3.2], aim: [6, 2.5, 0.5], result: [5, 2, 0] },
      { item: 'chest', stand: [1.5, 1, 2.5], aim: [1.5, 1, 4.5], result: [1, 1, 4] },
      { item: 'chest', stand: [2.5, 1, 2.5], aim: [2.5, 1, 4.5], result: [2, 1, 4] },
      { item: 'chest', stand: [4.5, 1, 2.5], aim: [4.5, 1, 4.5], result: [4, 1, 4] },
      { item: 'chest', stand: [5.5, 1, 2.5], aim: [5.5, 1, 4.5], result: [5, 1, 4] },
      { item: 'chest', stand: [2, 1, 1.8], aim: [1, 2.5, 4.5], result: [1, 2, 4] },
      { item: 'chest', stand: [2, 1, 1.8], aim: [3, 2.5, 4.5], result: [2, 2, 4] },
      { item: 'chest', stand: [5, 1, 1.8], aim: [4, 2.5, 4.5], result: [4, 2, 4] },
      { item: 'chest', stand: [5, 1, 1.8], aim: [6, 2.5, 4.5], result: [5, 2, 4] },
      { item: 'glass', stand: [1.9, 1, 2.9], aim: [0.5, 2.5, 2], result: [0, 2, 2] },
      { set: 'cobblestone', at: [[0, 1, 2]] },
      { item: 'spruce_fence_gate', stand: [8.5, 1, 2.5], aim: [6.5, 1, 2.5], result: [6, 1, 2] },
      { item: 'copper_block', stand: [1.6, 1, 2.5], aim: [3.5, 1, 2.5], result: [3, 1, 2] },
      { item: 'carved_pumpkin', stand: [1.9, 1, 2.5], aim: [3.4, 2, 2.5], wait: 100 },
      { clear: [[0, 1, 2], [3, 1, 2]] },
      { item: 'copper_chest', stand: [2.2, 1, 2.5], aim: [0.5, 1, 2.5], result: [0, 1, 2] },
    ]);
    t.check('Der Golem ist im Raum', t.mobs('copper_golem', [1, 1, 1], [5, 2, 3]).length === 1);
  },
};
