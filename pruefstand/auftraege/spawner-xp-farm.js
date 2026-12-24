/** Skelett-Spawner. Der Testspieler steht auf der vorderen Truhe und schlägt zweimal pro Sekunde durch den Schlitz. */
export default {
  tempo: 40,
  duration: 72_000,
  async run(t) {
    await t.setSpawner([4, 18, 4], 'skeleton');
    await t.join([3, 1, 4]);
    t.tester.teleport(t.point([4.6, 1, 4.5]));
    t.fight([5, 1, 4], [6, 2, 4], { weapon: 'diamond_sword' });
  },
};
