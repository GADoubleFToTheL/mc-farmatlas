/** Zwanzig Dorfbewohner auf einer Wiese, eine Spielstunde mit Tag, Nacht und Monstern. */
export default {
  tempo: 40,
  duration: 72_000,
  meadow: 15,
  commands: ['gamerule dodaylightcycle true', 'gamerule domobspawning true', 'time set 0'],
  async run(t) {
    await t.join([-13, 7, -13], { mode: 'Creative' });
    for (const x of [2, 4, 5, 7]) for (let z = 6; z <= 10; z++) await t.villager([x, 1, z]);
  },
  end(t, { mobs }) {
    t.check('Alle zwanzig Dorfbewohner leben', mobs['minecraft:villager_v2'] === 20, mobs['minecraft:villager_v2']);
  },
};
