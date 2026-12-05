// Deterministic seeded random numbers: the same seed always builds the same star field,
// asteroid belt and surface rocks, so screenshots and replays are reproducible.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function range(rng, low, high) {
  return low + rng() * (high - low);
}
