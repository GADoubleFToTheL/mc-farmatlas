/** Frisch gepflanzt, danach zwei Spielstunden ohne Zutun, mit Tag und Nacht: Im Dunkeln wächst Bambus nicht. */
export default {
  tempo: 60,
  duration: 144_000,
  commands: ['gamerule dodaylightcycle true', 'time set 0'],
};
