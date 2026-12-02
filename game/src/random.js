// A tiny seeded random source (mulberry32), so a ?seed=N run is reproducible
// and the screenshot scenes always stage the same frame.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** One element of `array`, uniformly. */
    pick(array) {
      return array[Math.floor(next() * array.length)];
    },
  };
}
