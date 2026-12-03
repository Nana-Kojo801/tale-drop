// Receiver maths, kept free of Web Audio and DOM so it can be tested.

export interface OnAir {
  id: string;
  freq: number;
  width: number;
  strength: number;
}

/** Strength of one signal at the needle: s × exp(−((f − f0) / w)²). */
export function strengthAt(sig: OnAir, f: number): number {
  const x = (f - sig.freq) / sig.width;
  return sig.strength * Math.exp(-x * x);
}

/** The strongest signal at frequency f, if any is audible at all. */
export function strongest(list: OnAir[], f: number): { id: string | null; s: number } {
  let best: { id: string | null; s: number } = { id: null, s: 0 };
  for (const sig of list) {
    const s = strengthAt(sig, f);
    if (s > best.s) best = { id: sig.id, s };
  }
  return best;
}

export const LOCK_LEVEL = 0.86;
export const LOCK_HOLD_MS = 700;

/**
 * Tracks the lock rule: strong enough, and the needle held still long
 * enough. Feed it every frame; it fires once per signal.
 */
export class LockTracker {
  private since = 0;
  private lastFreq = NaN;
  private candidate: string | null = null;

  update(now: number, freq: number, best: { id: string | null; s: number }): string | null {
    const moved = freq !== this.lastFreq;
    this.lastFreq = freq;
    if (!best.id || best.s < LOCK_LEVEL) {
      this.candidate = null;
      return null;
    }
    if (moved || best.id !== this.candidate) {
      this.candidate = best.id;
      this.since = now;
      return null;
    }
    if (now - this.since >= LOCK_HOLD_MS) {
      const id = this.candidate;
      this.candidate = null;
      this.since = Infinity;
      return id;
    }
    return null;
  }

  /** 0..1 progress towards a lock, for the eye's "settling" glow. */
  progress(now: number): number {
    if (!this.candidate || !Number.isFinite(this.since)) return 0;
    return Math.min(1, (now - this.since) / LOCK_HOLD_MS);
  }

  reset() {
    this.candidate = null;
    this.lastFreq = NaN;
  }
}

/** Position 0..1 across the dial glass for a frequency in a range. */
export function dialPos(freq: number, min: number, max: number): number {
  return (freq - min) / (max - min);
}

export function snap(freq: number, step: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(freq / step) * step));
}

/** Medium wave frequencies were usually given as metres too. */
export function metres(kcs: number): number {
  return Math.round(299792 / kcs);
}
