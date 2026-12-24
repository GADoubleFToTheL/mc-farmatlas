/** Drei Durchgänge mit drei bis vier Zutaten. Die Hebel legt der Testspieler um wie in der Anleitung. */
const ROUNDS = [
  { ingredients: ['nether_wart', 'sugar', 'redstone'], brew: 'long_swiftness', name: 'Schnelligkeit, lange Fassung' },
  { ingredients: ['nether_wart', 'magma_cream', 'redstone'], brew: 'long_fire_resistance', name: 'Feuerresistenz, lange Fassung' },
  { ingredients: ['nether_wart', 'glistering_melon_slice', 'glowstone_dust', 'gunpowder'], brew: 'strong_healing', name: 'Wurftrank der Heilung II' },
];
const BOTTLES = [1, 2, 0];
const INGREDIENTS = [2, 3, 0];
const RESULT = [2, 0, 1];
const FEED_LEVER = [0, 1, 1];
const DRAIN_LEVER = [3, 0, 1];

export default {
  tempo: 40,
  async run(t) {
    await t.join([2, 0, 4], { mode: 'Creative' });
    t.put(BOTTLES, 'potion', 3 * ROUNDS.length);
    t.put([2, 1, 0], 'blaze_powder', 1, { slot: 4 });
    for (const { ingredients, brew, name } of ROUNDS) {
      const start = t.tick;
      await t.wait(20);
      for (const item of ingredients) t.put(INGREDIENTS, item);
      await t.until(start + 2000);
      for (const [lever, pause] of [[FEED_LEVER, 20], [DRAIN_LEVER, 70], [DRAIN_LEVER, 20], [FEED_LEVER, 190]]) {
        await t.use(lever);
        await t.wait(pause);
      }
      const chest = t.block(RESULT).getComponent('minecraft:inventory').container;
      const types = [];
      for (let i = 0; i < chest.size; i++) {
        const potion = chest.getItem(i);
        if (potion) types.push(potion.getComponent('minecraft:potion').potionEffectType.id.replace('minecraft:', ''));
      }
      t.check(`Drei Tränke: ${name}`, types.filter((type) => type === brew).length === 3, types);
    }
  },
};
