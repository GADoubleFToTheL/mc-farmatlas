/** Acht Truhen, in jeder ein Muster. Der Golem verteilt zehn Minuten lang gemischte Items aus der Kupfertruhe. */
const CHESTS = {
  iron_ingot: [1, 1, 0], gold_ingot: [4, 1, 0], redstone: [1, 2, 0], coal: [4, 2, 0],
  cobblestone: [1, 1, 4], oak_log: [4, 1, 4], wheat: [1, 2, 4], bone: [4, 2, 4],
};

export default {
  tempo: 20,
  async run(t) {
    for (const [item, q] of Object.entries(CHESTS)) t.put(q, item);
    for (let i = 0; i < 3; i++) for (const item of Object.keys(CHESTS)) t.put([0, 1, 2], item, 64);
    await t.summon('copper_golem', [3, 1, 2]);
    await t.join([9, 1, 2], { mode: 'Creative' });
    await t.until(12_000);
    let sorted = 0;
    const wrong = [];
    for (const [item, q] of Object.entries(CHESTS)) {
      for (const [id, n] of Object.entries(t.content(q))) {
        if (id === `minecraft:${item}`) sorted += n - 1;
        else wrong.push(`${n} ${id} in der Truhe für ${item}`);
      }
    }
    t.check('Nichts liegt in der falschen Truhe', wrong.length === 0, wrong);
    t.check('Mindestens 300 Items sind verteilt', sorted >= 300, sorted);
  },
};
