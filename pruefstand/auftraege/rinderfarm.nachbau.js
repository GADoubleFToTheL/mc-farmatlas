/** Hebt den Graben aus, baut die Farm nach, lockt zwei Kühe hinein, schließt den Zaun und öffnet die Falltür mit einem Klick darüber hinweg. */
export default {
  tempo: 20,
  built: 0,
  meadow: 8,
  async run(t) {
    await t.join([-2, 3, 1]);
    await t.build([
      { clear: [1, 2, 3, 4, 5, 6, 7].flatMap((z) => [[3, 0, z], [3, 1, z], [3, 2, z]]) },
      { item: 'chest', stand: [3.5, 3, 8.25], aim: [3.5, 0.02, 7.3], result: [3, 0, 7] },
      { item: 'ladder', stand: [3.5, 0, 4.4], aim: [3.5, 1.5, 8], result: [3, 1, 7] },
      { item: 'ladder', stand: [3.5, 0, 4.4], aim: [3.5, 2.5, 8], result: [3, 2, 7] },
      { item: 'hopper', stand: [3.5, 0, 4.4], aim: [3.5, 0.5, 7], result: [3, 0, 6], sneak: true },
      { item: 'hopper', stand: [3.5, 0, 3.4], aim: [3.5, 0.5, 6], result: [3, 0, 5], sneak: true },
      { item: 'hopper', stand: [3.5, 0, 2.4], aim: [3.5, 0.5, 5], result: [3, 0, 4], sneak: true },
      { item: 'hopper', stand: [3.5, 0, 1.4], aim: [3.5, 0.5, 4], result: [3, 0, 3], sneak: true },
      { item: 'hopper', stand: [3.5, 3, 0.6], aim: [3.5, 0.85, 3], result: [3, 0, 2], sneak: true },
      { item: 'hopper', stand: [3.5, 3, 0.6], aim: [3.5, 0.85, 2], result: [3, 0, 1], sneak: true },
      { item: 'dirt', stand: [2.3, 3, 6.5], aim: [4, 1.5, 6.5], result: [3, 1, 6], sneak: true },
      { item: 'dirt', stand: [1.6, 3, 1.5], aim: [4, 2.5, 1.5], result: [3, 2, 1] },
      { item: 'dirt', stand: [1.6, 3, 2.5], aim: [4, 2.5, 2.5], result: [3, 2, 2] },
      { item: 'dirt', stand: [1.6, 3, 4.5], aim: [4, 2.5, 4.5], result: [3, 2, 4] },
      { item: 'dirt', stand: [1.6, 3, 5.5], aim: [4, 2.5, 5.5], result: [3, 2, 5] },
      { item: 'dirt', stand: [1.6, 3, 6.5], aim: [4, 2.5, 6.5], result: [3, 2, 6] },
      { item: 'trapdoor', stand: [4.7, 3, 3.5], aim: [3, 2.8, 3.5], result: [3, 2, 3] },
      { item: 'oak_fence', stand: [2.2, 3, 5], aim: [0.5, 3, 6.5], result: [0, 3, 6] },
      { item: 'oak_fence', stand: [2, 3, 5], aim: [1.5, 3, 6.5], result: [1, 3, 6] },
      { item: 'oak_fence', stand: [2.5, 3, 5], aim: [2.5, 3, 6.5], result: [2, 3, 6] },
      { item: 'oak_fence', stand: [3.5, 3, 5], aim: [3.5, 3, 6.5], result: [3, 3, 6] },
      { item: 'oak_fence', stand: [4.5, 3, 5], aim: [4.5, 3, 6.5], result: [4, 3, 6] },
      { item: 'oak_fence', stand: [5, 3, 5], aim: [5.5, 3, 6.5], result: [5, 3, 6] },
      { item: 'oak_fence', stand: [4.8, 3, 5], aim: [6.5, 3, 6.5], result: [6, 3, 6] },
      { item: 'oak_fence', stand: [2, 3, 5], aim: [0.5, 3, 5.5], result: [0, 3, 5] },
      { item: 'oak_fence', stand: [2, 3, 4.5], aim: [0.5, 3, 4.5], result: [0, 3, 4] },
      { item: 'oak_fence', stand: [2, 3, 3.5], aim: [0.5, 3, 3.5], result: [0, 3, 3] },
      { item: 'oak_fence', stand: [2, 3, 2.5], aim: [0.5, 3, 2.5], result: [0, 3, 2] },
      { item: 'oak_fence', stand: [2, 3, 2], aim: [0.5, 3, 1.5], result: [0, 3, 1] },
      { item: 'oak_fence', stand: [2.2, 3, 2], aim: [0.5, 3, 0.5], result: [0, 3, 0] },
      { item: 'oak_fence', stand: [5, 3, 5], aim: [6.5, 3, 5.5], result: [6, 3, 5] },
      { item: 'oak_fence', stand: [5, 3, 4.5], aim: [6.5, 3, 4.5], result: [6, 3, 4] },
      { item: 'oak_fence', stand: [5, 3, 3.5], aim: [6.5, 3, 3.5], result: [6, 3, 3] },
      { item: 'oak_fence', stand: [5, 3, 2.5], aim: [6.5, 3, 2.5], result: [6, 3, 2] },
      { item: 'oak_fence', stand: [5, 3, 2], aim: [6.5, 3, 1.5], result: [6, 3, 1] },
      { item: 'oak_fence', stand: [4.8, 3, 2], aim: [6.5, 3, 0.5], result: [6, 3, 0] },
      { item: 'oak_fence', stand: [2, 3, 2], aim: [1.5, 3, 0.5], result: [1, 3, 0] },
      { item: 'oak_fence', stand: [2.5, 3, 2], aim: [2.5, 3, 0.5], result: [2, 3, 0] },
      { item: 'oak_fence', stand: [4.5, 3, 2], aim: [4.5, 3, 0.5], result: [4, 3, 0] },
      { item: 'oak_fence', stand: [5, 3, 2], aim: [5.5, 3, 0.5], result: [5, 3, 0] },
      { ignore: [[3, 3, 0]] },
    ]);
    // Zwei Kühe nacheinander durch die Lücke im Zaun locken: Der Testspieler steht mit Weizen am anderen Ende der Weide.
    const inside = () => t.mobs('cow', [1, 3, 1], [5, 3, 5]).length;
    t.tester.teleport(t.point([3.5, 3, 4.8]));
    t.tester.setItem(new t.mc.ItemStack('minecraft:wheat', 1), 0, true);
    for (let cow = 1; cow <= 2; cow++) {
      await t.summon('cow', [3, 3, -4], { event: 'minecraft:spawn_adult' });
      for (let i = 0; i < 60 && inside() < cow; i++) await t.wait(20);
    }
    await t.build([{ item: 'oak_fence', stand: [3.5, 3, -1.6], aim: [3.5, 3, 0.5], result: [3, 3, 0] }]);
    t.tester.teleport(t.point([3.5, 3, 0.07]));
    await t.wait(200);
    t.check('Beide Kühe sind auf der Weide', inside() === 2, inside());
    // Die Falltür mit einem Klick über den Zaun öffnen. Steht eine Kuh davor, noch einmal probieren
    const open = () => t.block([3, 2, 3]).permutation.getState('open_bit');
    for (let i = 0; i < 10 && !open(); i++) {
      t.tester.lookAtLocation(t.point([3.5, 3, 3.5]));
      await t.wait(10);
      t.tester.interact();
      await t.wait(40);
    }
    t.check('Die Falltür geht über den Zaun hinweg auf', open());
  },
};
