/** Prüft die frei hängenden Stufen und den Staub am untersten Kolbenring. Darüber steht noch nichts. */
export default {
  tempo: 20,
  dimension: 'overworld',
  built: 5,
  async run(t) {
    await t.join([5, 1, 8]);
    await t.build([
      { clear: [[1, 4, 4], [1, 4, 5], [1, 4, 6], [1, 4, 7]] },
      { set: 'cobblestone', at: [[2, 4, 5]] },
      { item: 'smooth_stone_slab', stand: [1.72, 4, 6.6], aim: [2, 4.75, 5.5], result: [1, 4, 5] },
      { item: 'smooth_stone_slab', stand: [2.5, 4, 7.3], aim: [1.5, 4.75, 6], result: [1, 4, 6] },
      { item: 'smooth_stone_slab', stand: [2.5, 4, 8.3], aim: [1.5, 4.75, 7], result: [1, 4, 7] },
      { item: 'smooth_stone_slab', stand: [2.5, 4, 3.7], aim: [1.5, 4.75, 5], result: [1, 4, 4] },
      { clear: [[2, 4, 5]] },
      { item: 'redstone', stand: [2.5, 4, 6.4], aim: [2.5, 4, 5.5], result: [2, 4, 5] },
    ]);
  },
};
