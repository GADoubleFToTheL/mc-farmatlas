/** Baut die Farm auf dem fertigen Boden samt Golem von Hand nach. */
export default {
  tempo: 20,
  built: 1,
  meadow: 8,
  async run(t) {
    await t.join([1, 1, 4]);
    await t.build([
      { set: 'glass', at: [[1, 1, 0], [0, 1, 1], [2, 1, 1], [1, 2, 0], [0, 2, 1], [2, 2, 1]] },
      { item: 'snow', stand: [1.5, 1, 3.6], aim: [1.5, 1, 1.7], result: [1, 1, 1] },
      { item: 'snow', stand: [1.5, 1, 3.6], aim: [1.5, 2, 1.6], result: [1, 2, 1] },
      { item: 'trapdoor', stand: [1.5, 1, 4.5], aim: [1.5, 2.3, 2], result: [1, 2, 2], clicks: 1 },
      { item: 'carved_pumpkin', stand: [0.5, 3, 1.5], aim: [1.5, 3, 1.5] },
      { wait: 10 },
      { item: 'smooth_stone_slab', stand: [1.5, 3, 0.5], aim: [0.5, 3, 1.5], result: [0, 3, 1] },
      { item: 'smooth_stone_slab', stand: [2.6, 3, 1.6], aim: [1, 3.2, 1.5], result: [1, 3, 1] },
      { item: 'smooth_stone_slab', stand: [1.5, 3, 0.4], aim: [2.5, 3, 1.5], result: [2, 3, 1] },
      { ignore: [[1, 1, 1]] },
    ]);
    t.check('Der Schneegolem steht im Gehäuse', t.mobs('snow_golem', [1, 1, 1], [1, 3, 1]).length === 1);
  },
};
