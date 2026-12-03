import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCond, validateStory, walkCond, type Cond } from '@taledrop/game-kit';
import { story } from './helpers.ts';

const journal = JSON.parse(readFileSync(new URL('../story/journal.json', import.meta.url), 'utf8')) as {
  goals: { if: string; text: string }[];
  notes: { if: string; text: string }[];
  people: { id: string; name: string; notes: { if: string; text: string }[] }[];
  hints: { if: string; tiers: string[] }[];
};

describe('001-lantern-hour story', () => {
  it('passes full validation: every ending reachable, thresholds met, no errors', async () => {
    const { story: s, options } = await story();
    const report = validateStory(s, options);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.endings.map((e) => e.id).sort()).toEqual(['ending_dead_air', 'ending_handover', 'ending_held', 'ending_lantern']);
    for (const e of report.endings) expect(e.reachable).toBe(true);
  }, 120_000);

  it('journal conditions only name flags, items, vars and scenes that exist', async () => {
    const { story: s } = await story();
    const conds: [string, string][] = [
      ...journal.goals.map((g) => [g.if, g.text] as [string, string]),
      ...journal.notes.map((n) => [n.if, n.text] as [string, string]),
      ...journal.people.flatMap((p) => p.notes.map((n) => [n.if, `${p.name}: ${n.text}`] as [string, string])),
      ...journal.hints.map((h) => [h.if, h.tiers[0]] as [string, string]),
    ];
    const bad: string[] = [];
    for (const [src, label] of conds) {
      let c: Cond;
      try {
        c = parseCond(src);
      } catch (err) {
        bad.push(`${label}: ${(err as Error).message}`);
        continue;
      }
      walkCond(c, (leaf) => {
        if (leaf.t === 'flag' && !(leaf.name in s.meta.flags)) bad.push(`${label}: unknown flag ${leaf.name}`);
        if (leaf.t === 'item' && !(leaf.name in s.meta.items)) bad.push(`${label}: unknown item ${leaf.name}`);
        if (leaf.t === 'var' && !(leaf.name in s.meta.vars)) bad.push(`${label}: unknown var ${leaf.name}`);
        if (leaf.t === 'seen' && !(leaf.scene in s.scenes)) bad.push(`${label}: unknown scene ${leaf.scene}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('every signal condition parses and names real flags', async () => {
    const { story: s } = await story();
    const sigs = JSON.parse(readFileSync(new URL('../story/signals.json', import.meta.url), 'utf8')).signals as Record<string, { if?: string; knownIf?: string }>;
    const bad: string[] = [];
    for (const [id, sig] of Object.entries(sigs)) {
      for (const src of [sig.if, sig.knownIf]) {
        if (src === undefined) continue;
        try {
          walkCond(parseCond(src), (leaf) => {
            if (leaf.t === 'flag' && !(leaf.name in s.meta.flags)) bad.push(`${id}: unknown flag ${leaf.name}`);
          });
        } catch (err) {
          bad.push(`${id}: ${(err as Error).message}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('every hint has two or three tiers, each a real sentence', () => {
    for (const h of journal.hints) {
      expect(h.tiers.length).toBeGreaterThanOrEqual(2);
      expect(h.tiers.length).toBeLessThanOrEqual(3);
      for (const t of h.tiers) expect(t.length).toBeGreaterThan(10);
    }
  });

  it('contains no leftover drafting text', async () => {
    const { story: s } = await story();
    const all = Object.values(s.scenes)
      .flatMap((sc) => [...sc.paras.map((p) => p.text), ...sc.choices.map((c) => c.text)])
      .join('\n');
    expect(all).not.toMatch(/SKELETON|TODO|TBD|lorem|—/i);
    // Conditions only work at the start of a paragraph; anywhere else they'd be printed.
    expect(all).not.toMatch(/\[(if |first\]|again\])/);
  });
});
