/**
 * Jeder Dorfbewohner kommt in seine Zelle, erst danach kommt sein Arbeitsblock dazu. Drei Spieltage später muss er noch
 * dort sein, den passenden Beruf haben und mindestens fünfmal aufgefüllt haben: zweimal am Tag, am ersten manchmal nur einmal.
 */
const PROFESSION = { composter: 1, fletching_table: 4, lectern: 5, brewing_stand: 7, blast_furnace: 8, smithing_table: 10, stonecutter_block: 13 };

export default {
  tempo: 40,
  commands: ['gamerule dodaylightcycle true', 'time set 0'],
  async run(t) {
    const cells = [1, 7].flatMap((z) => [1, 3, 5, 7, 9].map((x) => ({ home: [x, 1, z], desk: t.block([x, 1, z === 1 ? 2 : 6]) })));
    for (const cell of cells) {
      cell.permutation = cell.desk.permutation;
      cell.desk.setType('minecraft:air');
    }
    const restocks = new Map();
    t.mc.world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
      if (eventId.includes('resupply')) restocks.set(entity.id, (restocks.get(entity.id) ?? 0) + 1);
    });
    await t.join([5, 1, 4], { mode: 'Creative' });
    for (const cell of cells) {
      cell.villager = await t.villager(cell.home);
      await t.wait(400);
      cell.desk.setPermutation(cell.permutation);
      await t.wait(200);
    }
    await t.until(72_000);
    for (const { home, desk, villager: v } of cells) {
      const at = v.isValid ? t.toPlan(v.location).map(Math.floor) : [];
      const job = v.isValid ? v.getComponent('minecraft:variant').value : undefined;
      const name = desk.typeId.replace('minecraft:', '');
      const n = restocks.get(v.id) ?? 0;
      t.check(`Zelle ${home[0]}/${home[2]} (${name})`, at[0] === home[0] && at[2] === home[2] && job === PROFESSION[name] && n >= 5, `Beruf ${job}, ${n}-mal aufgefüllt`);
    }
  },
};
