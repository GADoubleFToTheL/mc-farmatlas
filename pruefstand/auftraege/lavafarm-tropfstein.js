/** Ist ein Kessel voll, wird er sofort geleert und zählt als ein Eimer Lava. */
export default {
  tempo: 60,
  duration: 144_000,
  run(t) {
    const cauldrons = [1, 2, 3].map((x) => t.block([x, 0, 1]));
    const empty = cauldrons[0].permutation;
    t.every(20, () => {
      for (const cauldron of cauldrons) {
        if (cauldron.permutation.getState('fill_level') < 6) continue;
        cauldron.setPermutation(empty);
        t.gained('lava_bucket');
      }
    });
  },
};
