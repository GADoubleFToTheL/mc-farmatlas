/** Frisch gesät, nach 80 Minuten geerntet: Der Testspieler drückt den Knopf einmal an und einmal aus. */
const BUTTON = [1, 3, 0];

export default {
  tempo: 60,
  duration: 98_000,
  commands: ['gamerule dodaylightcycle true', 'time set 0'],
  async run(t) {
    await t.join([1, 3, -2], { mode: 'Creative' });
    // Der Bauplan zeigt reife Pflanzen.
    for (let x = 1; x <= 9; x++) {
      for (let z = 1; z <= 7; z++) {
        const plant = t.block([x, 2, z]);
        if (plant.permutation.getState('growth') === 7) plant.setPermutation(plant.permutation.withState('growth', 0));
      }
    }
    await t.until(96_000);
    await t.use(BUTTON);
    await t.wait(100);
    await t.use(BUTTON);
  },
};
