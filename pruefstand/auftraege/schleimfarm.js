/** Der Testspieler wartet 34 Blöcke über der Truhe. Der Glasdeckel ersetzt das Gestein, das sonst über der Farm liegt. */
export default {
  tempo: 40,
  duration: 72_000,
  commands: ['gamerule dodaylightcycle true', 'gamerule domobspawning true'],
  // Schleim-Chunks liegen in Bedrock in jeder Welt an denselben Stellen. Die Truhe steht auf Höhe 28.
  places: [
    { x: -2, y: 28, z: 62 },
    { x: 462, y: 28, z: 14, rot: 1 },
    { x: -194, y: 28, z: 14, rot: 2, mirror: true },
    { x: -322, y: 28, z: -178, rot: 3 },
  ],
  async run(t) {
    t.command('fill {0,12,0} {20,12,20} glass');
    await t.join([10, 34, 10], { mode: 'Creative' });
  },
};
