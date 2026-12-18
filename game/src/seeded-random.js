// Deterministic randomness for TRILANE. Every shuffle, draft offer and enemy
// decision draws from one seeded stream, so a seed always replays the same duel
// and screenshot staging can pin an exact board state.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithSeed(items, random) {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = deck[i];
    deck[i] = deck[j];
    deck[j] = held;
  }
  return deck;
}

export function randomIntBelow(random, bound) {
  return Math.floor(random() * bound);
}

export function pickDistinct(random, pool, count) {
  const shuffled = shuffleWithSeed(pool, random);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}
