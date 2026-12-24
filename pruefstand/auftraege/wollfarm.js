/** Ein weißes Schaf je Farm, zwei Spielstunden mit Tag und Nacht. */
export default {
  tempo: 40,
  duration: 144_000,
  meadow: 4,
  commands: ['gamerule dodaylightcycle true'],
  async run(t) {
    await t.join([2, 3, 8], { mode: 'Creative' });
    await t.summon('hopper_minecart', [2, 1, 1]);
    const [sheep] = await t.summon('sheep', [2, 3, 1], { event: 'minecraft:spawn_adult' });
    await t.wait(1);
    sheep.getComponent('minecraft:color').value = 0;
  },
  end(t) {
    t.check('Das Schaf ist noch da', t.mobs('sheep', [1, 3, 0], [3, 4, 2]).length === 1);
  },
};
