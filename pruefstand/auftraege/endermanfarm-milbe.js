/** Die benannte Endermilbe sitzt in der Lore, der Testspieler steht unten in der Kabine und schlägt zweimal pro Sekunde zu. */
export default {
  tempo: 40,
  duration: 72_000,
  commands: ['gamerule domobspawning true'],
  // Zwischen der Hauptinsel und den äußeren Inseln, dort ist kein Land in der Nähe.
  places: [
    { x: 307, y: 20, z: 5 },
    { x: 660, y: 20, z: -11, rot: 1 },
    { x: 797, y: 20, z: 38, rot: 2, mirror: true },
    { x: 934, y: 20, z: 87, rot: 3 },
  ],
  async run(t) {
    await t.join([7, 1, 9]);
    // Das Schild gibt es oben neben der Lore. Ohne echtes Namensschild verschwindet die Milbe, sobald der Spieler unten ist.
    t.tester.teleport(t.point([9, 48, 7.5]));
    const [mite] = await t.summon('endermite', [7, 48, 7]);
    const [cart] = await t.summon('minecart', [7, 48, 7]);
    await t.wait(1);
    cart.getComponent('minecraft:rideable').addRider(mite);
    const tag = new t.mc.ItemStack('minecraft:name_tag');
    tag.nameTag = 'Milbe';
    t.tester.setItem(tag, 0, true);
    await t.wait(1);
    t.tester.interactWithEntity(mite);
    await t.wait(2);
    await t.join([7, 1, 9]);
    t.fight([6, 2, 6], [7, 4, 7]);
  },
  end(t) {
    t.check('Die Milbe sitzt noch oben', t.mobs('endermite', [6, 47, 6], [8, 49, 8]).length === 1);
  },
};
