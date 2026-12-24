/** Nimmt den Block 60-mal weg und schaut nach anderthalb Sekunden, ob der nächste daliegt. */
export default {
  tempo: 20,
  async run(t) {
    let back = 0;
    await t.until(200);
    for (let i = 0; i < 60; i++) {
      t.command('setblock {2,1,1} air destroy');
      await t.wait(30);
      if (t.block([2, 1, 1]).typeId === 'minecraft:basalt') back++;
      await t.wait(70);
    }
    t.check('Nach anderthalb Sekunden liegt der nächste Basalt da', back === 60, `${back} von 60`);
  },
};
