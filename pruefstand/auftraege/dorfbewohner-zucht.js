/**
 * Zwei Durchgänge, erst mit 40 Broten, dann mit 160 Karotten. Dazwischen kommen die großen Kinder 110 Blöcke weit weg
 * in eine Grube mit einem Bett, denn erst dort geben sie ihre alten Betten frei.
 */
export default {
  tempo: 40,
  meadow: 15,
  commands: ['gamerule dodaylightcycle true', 'gamerule domobspawning true', 'time set 0'],
  async run(t) {
    const all = () => t.mobs('villager_v2');
    const inRoom = (e) => {
      const [x, , z] = t.toPlan(e.location);
      return x > 0.8 && x < 7.2 && z > 3.05 && z < 10.05;
    };
    const inTower = (e) => {
      const [x, y, z] = t.toPlan(e.location);
      return x > 3 && x < 5 && y > 2.9 && z > 1 && z < 3.05;
    };
    const report = (round) => {
      const children = all().filter(inRoom);
      const small = children.filter((e) => e.hasComponent('minecraft:is_baby')).length;
      t.check(`Durchgang ${round}: Acht Kinder sind im Zimmer groß geworden`, children.length === 8 && small === 0, `${children.length}, davon noch klein: ${small}`);
      const parents = all().filter(inTower).length;
      t.check(`Durchgang ${round}: Niemand ist entkommen, die Eltern sitzen im Turm`, all().length === 10 && parents === 2, `${all().length} Dorfbewohner, ${parents} im Turm`);
    };
    await t.join([25, 1, -8], { mode: 'Creative' });
    await t.villager([3, 3, 1]);
    await t.villager([4, 3, 2]);
    await t.until(100);
    t.drop([3, 3, 1], 'bread', 40);
    await t.until(51_900);
    report(1);

    const { x, y, z } = t.pos([0, 0, 0]);
    const pit = { x: x + 110, y: y - 3, z };
    t.command(`tickingarea add circle ${pit.x} ${pit.y} ${pit.z} 1 grube${x}`);
    await t.wait(100);
    t.command(`fill ${pit.x - 6} ${pit.y - 1} ${pit.z - 6} ${pit.x + 6} ${y} ${pit.z + 6} dirt`);
    t.command(`fill ${pit.x - 5} ${pit.y} ${pit.z - 5} ${pit.x + 5} ${y} ${pit.z + 5} air`);
    t.command(`structure save bett${x} {1,1,4} {2,1,4} false memory true`);
    t.command(`structure load bett${x} ${pit.x - 2} ${pit.y} ${pit.z - 2}`);
    await t.wait(50);
    for (const e of all().filter(inRoom)) e.teleport({ x: pit.x + 0.5, y: pit.y, z: pit.z + 0.5 });
    await t.until(53_200);
    for (const n of [64, 64, 32]) t.drop([3, 3, 1], 'carrot', n);
    // Die letzten kommen manchmal erst am nächsten Morgen, und dann brauchen sie noch einen Tag.
    await t.until(105_000);
    report(2);
  },
};
