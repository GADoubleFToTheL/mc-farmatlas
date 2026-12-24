/** Nimmt den Block 60-mal weg und schaut nach anderthalb Sekunden, ob der nächste daliegt. */
export default {
  tempo: 20,
  async run(t) {
    let back = 0;
    await t.until(200);
    for (let i = 0; i < 60; i++) {
      t.command('setblock {3,2,1} air destroy');
      await t.wait(30);
      if (t.block([3, 2, 1]).typeId === 'minecraft:cobblestone') back++;
      await t.wait(70);
    }
    t.check('Nach anderthalb Sekunden liegt der nächste Bruchstein da', back === 60, `${back} von 60`);
  },
};
