import { describe, expect, it } from 'vitest';
import { createRng } from '@taledrop/game-kit';
import { play, suggest, fallible, randomAssignment, newSiege, resolveTurn, type Prep } from '../src/siege/rules.ts';

const NIGHTS = 4000;
const base: Prep = { crew: ['win', 'dorrie'], alfieTurned: false, timber: false, hose: false, bled: false, transmitterLive: false, queued: false };
type Policy = 'expert' | 'fallible' | 'random';

function rate(prep: Prep, kind: Policy) {
  let held = 0;
  let lantern = 0;
  for (let i = 0; i < NIGHTS; i++) {
    const r = createRng(9000 + i);
    const out = play(prep, 1000 + i, (s) =>
      kind === 'expert' ? suggest(s, prep) : kind === 'fallible' ? fallible(s, prep, r.next) : randomAssignment(s, prep, r.next),
    );
    if (out.outcome === 'held') held++;
    if (out.outcome === 'held' && out.cosmoSpoke && out.fleetSailed) lantern++;
  }
  return { held: held / NIGHTS, lantern: lantern / NIGHTS };
}

// Typical nights, from nothing prepared to the fullest route.
const configs: Record<string, Prep> = {
  bare: base,
  withLenny: { ...base, crew: ['win', 'dorrie', 'lenny'] },
  goodPrep: { ...base, crew: ['win', 'dorrie', 'gordon', 'lenny'], timber: true, hose: true, bled: true, transmitterLive: true },
  fullest: { ...base, crew: ['win', 'dorrie', 'gordon', 'lenny', 'cosmo'], timber: true, hose: true, transmitterLive: true, queued: true, alfieTurned: true },
  cosmoThin: { ...base, crew: ['win', 'dorrie', 'cosmo'], transmitterLive: true, timber: true, queued: true },
  cosmoValve: { ...base, crew: ['win', 'dorrie', 'cosmo'], transmitterLive: true, hose: true, timber: true, bled: true },
};

describe('siege balance (4,000 seeded nights per row)', () => {
  const results = Object.fromEntries(
    Object.entries(configs).map(([k, p]) => [k, { expert: rate(p, 'expert'), fallible: rate(p, 'fallible'), random: rate(p, 'random') }]),
  );
  it('random play almost always loses', () => {
    expect(results.bare.random.held).toBeLessThan(0.05);
    expect(results.goodPrep.random.held).toBeLessThan(0.2);
  });
  it('sensible play with nothing prepared wins sometimes, not usually', () => {
    expect(results.bare.fallible.held).toBeGreaterThan(0.1);
    expect(results.bare.fallible.held).toBeLessThan(0.4);
    expect(results.bare.expert.held).toBeGreaterThan(0.35);
    expect(results.bare.expert.held).toBeLessThan(0.75);
  });
  it('allies and preparation make the difference', () => {
    expect(results.withLenny.fallible.held).toBeGreaterThan(results.bare.fallible.held + 0.3);
    expect(results.goodPrep.fallible.held).toBeGreaterThan(0.9);
  });
  it('the fullest night is winnable but not automatic', () => {
    expect(results.fullest.fallible.lantern).toBeGreaterThan(0.8);
    expect(results.cosmoThin.fallible.lantern).toBeGreaterThan(0.5);
    expect(results.cosmoThin.fallible.lantern).toBeLessThan(0.95);
    expect(results.cosmoValve.fallible.lantern).toBeGreaterThan(0.35);
    expect(results.cosmoValve.fallible.lantern).toBeLessThan(0.85);
  });
});

describe('siege rules', () => {
  it('opens gently: three men at the west door that Win and Dorrie can hold', () => {
    const s = newSiege(base, 1);
    expect(s.plan).toEqual({ west: 3, north: 0, hatch: 0 });
    const n = resolveTurn(s, { win: 'west', dorrie: 'west' }, base);
    expect(n.damage.west).toBe(0);
    expect(n.morale).toBeLessThan(s.morale);
  });
  it('is deterministic for a seed and survives a JSON round trip', () => {
    const prep = configs.goodPrep;
    const a = play(prep, 77, (s) => suggest(s, prep));
    let s = newSiege(prep, 77);
    while (!s.outcome) s = resolveTurn(JSON.parse(JSON.stringify(s)), suggest(s, prep), prep);
    expect(s).toEqual(a);
  });
  it('the generator fails when untended, and the hose fails with it', () => {
    const prep: Prep = { ...base, hose: true };
    let s = newSiege(prep, 3);
    s = resolveTurn(s, { win: 'west', dorrie: 'west' }, prep);
    s = resolveTurn(s, { win: 'west', dorrie: 'north' }, prep);
    expect(s.genUp).toBe(false);
  });
  it('the appeal needs the transmitter and power, and Cosmo on the mic is recorded', () => {
    const prep: Prep = { ...base, crew: ['win', 'dorrie', 'cosmo'], transmitterLive: true };
    let s = newSiege(prep, 5);
    s = resolveTurn(s, { win: 'west', dorrie: 'west', cosmo: 'mic' }, prep);
    expect(s.appeal).toBe(3);
    expect(s.cosmoSpoke).toBe(true);
    const dead: Prep = { ...prep, transmitterLive: false };
    const t = resolveTurn(newSiege(dead, 5), { win: 'west', dorrie: 'west', cosmo: 'mic' }, dead);
    expect(t.appeal).toBe(0);
    expect(t.cosmoSpoke).toBe(false);
  });
});
