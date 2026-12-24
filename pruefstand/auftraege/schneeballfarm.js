/** Bei Dauerregen: Der Testspieler räumt eine Minute lang viermal pro Sekunde den Schnee unter dem Golem weg. */
export default {
  tempo: 20,
  commands: ['weather rain 1000000'],
  async run(t) {
    const [golem] = await t.summon('snow_golem', [1, 1, 1]);
    await t.join([1, 1, 2]);
    await t.wait(40);
    t.dig([1, 1, 1], { every: 5, item: 'iron_shovel', face: 'south' });
    await t.wait(1200);
    const balls = t.count()['minecraft:snowball'] ?? 0;
    t.check('Mindestens 200 Schneebälle in einer Minute', balls >= 200, balls);
    t.check('Der Golem lebt trotz Regen', golem.isValid);
  },
};
