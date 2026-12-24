/** Rund 700 bunt gemischte Items laufen durch. Am Ende darf in keinem Behälter etwas Fremdes liegen und nichts fehlen. */
const COLUMN = { iron_ingot: 2, coal: 3, redstone: 4, cobblestone: 5 };
const ITEMS = [...Object.keys(COLUMN), 'dirt', 'stick'];

export default {
  tempo: 60,
  async run(t) {
    // Platzhalter in den Filtern: Stöcke mit eigenem Namen, sonst stapelt sich ein gewöhnlicher Stock dazu.
    for (const x of Object.values(COLUMN)) for (let slot = 1; slot < 5; slot++) t.put([x, 3, 4], 'stick', 1, { slot, name: 'Platzhalter' });
    await t.wait(200);
    const before = t.count();
    const sent = {};
    for (let round = 0; round < 4; round++) {
      for (let slot = 0; slot < 27; slot++) {
        const item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
        const n = 1 + Math.floor(Math.random() * 13);
        t.put([0, 5, 4], item, n, { slot });
        sent[item] = (sent[item] ?? 0) + n;
      }
      await t.wait(4000);
    }
    const after = t.count();
    for (const [item, x] of Object.entries(COLUMN)) {
      const barrel = t.content([x, 2, 5]);
      t.check(`Im Fass für ${item} liegt nur ${item}`, Object.keys(barrel).join() === `minecraft:${item}`, barrel);
    }
    const rest = t.content([6, 4, 4]);
    t.check('In der Restekiste liegt nur, wofür es kein Fach gibt', Object.keys(rest).every((id) => ['minecraft:dirt', 'minecraft:stick'].includes(id)), rest);
    t.check('Kein Item fehlt', ITEMS.every((item) => (after[`minecraft:${item}`] ?? 0) - (before[`minecraft:${item}`] ?? 0) === (sent[item] ?? 0)), sent);
  },
};
