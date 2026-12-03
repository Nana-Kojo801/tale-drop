import { describe, expect, it } from 'vitest';
import { strengthAt, strongest, LockTracker, LOCK_HOLD_MS, metres, snap } from '../src/receiver/signal.ts';
import { signals, ranges } from '../story/transform.ts';

describe('receiver', () => {
  it('peaks at the centre frequency and falls away', () => {
    const s = { id: 'a', freq: 1321, width: 6, strength: 1 };
    expect(strengthAt(s, 1321)).toBe(1);
    expect(strengthAt(s, 1324)).toBeGreaterThan(0.7);
    expect(strengthAt(s, 1340)).toBeLessThan(0.01);
  });
  it('locks only after holding still on a strong signal', () => {
    const t = new LockTracker();
    const list = [{ id: 'a', freq: 200, width: 3, strength: 0.95 }];
    expect(t.update(0, 200, strongest(list, 200))).toBeNull();
    expect(t.update(LOCK_HOLD_MS - 10, 200, strongest(list, 200))).toBeNull();
    expect(t.update(LOCK_HOLD_MS + 10, 200, strongest(list, 200))).toBe('a');
    expect(t.update(LOCK_HOLD_MS + 500, 200, strongest(list, 200))).toBeNull();
    const u = new LockTracker();
    u.update(0, 205, strongest(list, 205));
    expect(u.update(2000, 205, strongest(list, 205))).toBeNull();
  });
  it('every signal can lock on its own range grid', () => {
    for (const [id, sig] of Object.entries(signals)) {
      const r = ranges[sig.range];
      const f = snap(sig.freq, r.step, r.min, r.max);
      expect(strengthAt({ id, ...sig }, f), id).toBeGreaterThanOrEqual(0.86);
      expect(sig.freq).toBeGreaterThanOrEqual(r.min);
      expect(sig.freq).toBeLessThanOrEqual(r.max);
    }
  });
  it('knows its metres', () => {
    expect(metres(1321)).toBe(227);
    expect(metres(1185)).toBe(253);
  });
});
