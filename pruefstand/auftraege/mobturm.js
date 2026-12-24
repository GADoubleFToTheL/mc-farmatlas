/** Der Testspieler wartet vor der Truhe, eine Spielstunde mit Tag und Nacht in sonst leerer Welt. */
export default {
  tempo: 40,
  duration: 72_000,
  commands: ['gamerule dodaylightcycle true', 'gamerule domobspawning true'],
  run: (t) => t.join([9, 0, 13]),
};
