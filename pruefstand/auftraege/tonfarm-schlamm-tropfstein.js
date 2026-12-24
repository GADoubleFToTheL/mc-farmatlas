/** Fertiger Ton wird sofort durch neuen Schlamm ersetzt und gezählt. */
export default {
  tempo: 60,
  duration: 72_000,
  run(t) {
    const field = [0, 1, 2].flatMap((x) => [0, 1, 2].map((z) => t.block([x, 2, z])));
    t.every(20, () => {
      for (const block of field) {
        if (block.typeId !== 'minecraft:clay') continue;
        block.setType('minecraft:mud');
        t.gained('clay');
      }
    });
  },
};
