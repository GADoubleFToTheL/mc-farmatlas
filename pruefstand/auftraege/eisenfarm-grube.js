/**
 * Zwanzig Dorfbewohner in der Grube, rundherum Wiese. Eine Spielstunde mit Tag, Nacht und Monstern.
 * Der Ertrag schwankt stark, manche Stunde bringt nur ein Drittel. Fällt der Lauf allein deshalb durch, starte ihn noch einmal.
 */
const COLUMNS = { 4: [4, 5, 6, 7, 8], 5: [5, 6, 7, 8], 6: [4, 7, 8], 7: [4, 5, 6, 8], 8: [4, 5, 6, 7] };

export default {
  tempo: 40,
  duration: 72_000,
  meadow: 15,
  commands: ['gamerule dodaylightcycle true', 'gamerule domobspawning true', 'time set 0'],
  async run(t) {
    await t.join([6, 14, 30], { mode: 'Creative' });
    for (const [z, columns] of Object.entries(COLUMNS)) for (const x of columns) await t.villager([x, 3, Number(z)]);
  },
  end(t, { mobs }) {
    t.check('Alle zwanzig Dorfbewohner leben', mobs['minecraft:villager_v2'] === 20, mobs['minecraft:villager_v2']);
  },
};
