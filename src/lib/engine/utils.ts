// Seeded PRNG and utility functions for deterministic game simulation

/**
 * Mulberry32 - simple, fast seeded PRNG.
 * Given the same seed, always produces the same sequence.
 */
export function createSeededRandom(seed: number, week: number) {
  // Combine seed and week so each week has a different but deterministic sequence
  let state = (seed + week * 2654435761) >>> 0;

  function next(): number {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    /** Random float between 0 and 1 */
    random: next,

    /** Random float between min and max */
    between(min: number, max: number): number {
      return min + next() * (max - min);
    },

    /** Random integer between min and max (inclusive) */
    intBetween(min: number, max: number): number {
      return Math.floor(min + next() * (max - min + 1));
    },

    /** Returns true with given probability (0-1) */
    chance(probability: number): boolean {
      return next() < probability;
    },

    /** Pick a random element from an array */
    pick<T>(array: T[]): T {
      return array[Math.floor(next() * array.length)];
    },

    /** Pick from a weighted distribution { outcome: probability } */
    weighted<T extends string>(distribution: Record<T, number>): T {
      const entries = Object.entries(distribution) as [T, number][];
      const roll = next();
      let cumulative = 0;
      for (const [outcome, probability] of entries) {
        cumulative += probability as number;
        if (roll < cumulative) return outcome;
      }
      return entries[entries.length - 1][0];
    },

    /** Add Gaussian noise to a value. factor=0.2 means ±20% typical variation */
    noisy(value: number, factor: number): number {
      // Box-Muller transform for normal distribution
      const u1 = next();
      const u2 = next();
      const normal = Math.sqrt(-2 * Math.log(u1 || 0.0001)) * Math.cos(2 * Math.PI * u2);
      return value * (1 + normal * factor);
    },
  };
}

export type SeededRandom = ReturnType<typeof createSeededRandom>;

/** Clamp a number between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Round to N decimal places */
export function round(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/** Format currency */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

/** Format percentage */
export function formatPercent(value: number): string {
  return `${round(value * 100, 1)}%`;
}

/** Deep clone game state (no classes, pure data) */
export function cloneState<T>(state: T): T {
  return JSON.parse(JSON.stringify(state));
}
