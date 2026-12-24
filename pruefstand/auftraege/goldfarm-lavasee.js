/**
 * Über zwei großen Lavaseen in natürlichem Gelände, das in der Welt des Prüfstands immer gleich ist. Der Testspieler steht
 * in der Kabine und schlägt zweimal pro Sekunde zu.
 */
export default {
  tempo: 40,
  duration: 72_000,
  commands: ['gamerule domobspawning true'],
  places: [
    { x: 64, y: 45, z: 208 },
    { x: -182, y: 75, z: 568, rot: 2, mirror: true },
  ],
  async run(t) {
    await t.join([12, 1, 14]);
    t.fight([11, 2, 11], [12, 4, 12]);
    // Goldschwerter lassen sich nicht stapeln, ohne Leeren wäre die Truhe bald voll.
    for (let tick = 12_000; tick < 72_000; tick += 12_000) {
      await t.until(tick);
      t.collect([11, 1, 13], [11, 1, 11], [11, 1, 12], [12, 1, 11], [12, 1, 12]);
    }
  },
};
