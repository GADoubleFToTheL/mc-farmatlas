/**
 * Der Testspieler steht auf den Stufen direkt hinter der Truhe und schlägt zweimal pro Sekunde mit einem Diamantschwert zu.
 * Die Stelle ist knapp: Auf der Truhe (bis z 8,25) verdeckt das Glas die Lohen, ab z 8,6 reicht das Schwert nicht mehr.
 */
export default {
  tempo: 40,
  duration: 72_000,
  // Im Nether steht die Farm mitten im Gestein. An diesen Plätzen liegt keine Lava daneben.
  places: [
    { x: 13, y: 60, z: -22, rot: 2 },
    { x: -160, y: 61, z: -300, rot: 3, mirror: true },
  ],
  async run(t) {
    await t.setSpawner([5, 9, 5], 'blaze');
    await t.join([5, 1, 9]);
    t.tester.teleport(t.point([5.5, 0.5, 8.35]));
    t.fight([5, 1, 5], [5, 2, 6], { weapon: 'diamond_sword' });
  },
};
