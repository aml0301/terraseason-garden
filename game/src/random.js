// Seeded PRNG so ?seed=N and screenshot scenes are reproducible.
export function createRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) / 4294967296);
  };
}
