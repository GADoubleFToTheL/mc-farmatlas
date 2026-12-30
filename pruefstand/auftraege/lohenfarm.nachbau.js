/** Prüft den Block neben der Redstone-Fackel, die frei hängenden Stufen und den Staub am untersten Kolbenring. Darüber steht noch nichts. */
export default {
  tempo: 20,
  dimension: 'overworld',
  built: 5,
  async run(t) {
    await t.join([5, 1, 8]);
    await t.build([
      // Außen neben der Fackel gibt es keinen anderen Block, an den man klicken könnte.
      { clear: [[1, 2, 8], [2, 2, 8]] },
      { set: 'glass', at: [[0, 1, 8]] },
      { item: 'redstone_torch', stand: [4.5, 0.5, 8.4], aim: [2.5, 2.5, 9], result: [2, 2, 8] },
      { item: 'cobblestone', stand: [0.3, 2, 8.5], aim: [2.42, 2.5, 8.82], result: [1, 2, 8] },
      { clear: [[0, 1, 8]] },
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
