/**
 * Deterministic pseudo-random number generation.
 *
 * Every puzzle in the game is derived from a seed, so level 4 of stage 2 is the same
 * puzzle on every device and every replay. See ADR-0003.
 */

export type Rng = () => number;

/** xmur3 string hash — turns a seed string into a 32-bit integer. */
export function hashSeed(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h ^= h >>> 16) >>> 0;
}

/** mulberry32 — small, fast, good enough statistically for puzzle generation. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(seed: string): Rng {
  return mulberry32(hashSeed(seed));
}

/** Inclusive on both ends. */
export function randInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick() on an empty list');
  return items[Math.floor(rng() * items.length)];
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(rng, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Parity (XOR fold) of a boolean list. Returns 0 or 1. */
export function parity(bits: readonly boolean[]): number {
  return bits.reduce<number>((acc, b) => acc ^ (b ? 1 : 0), 0);
}
