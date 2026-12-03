// The boarding: a turn-based night defence. Pure functions over plain data,
// so the UI, the save file and the balance simulation all share one engine.
// Numbers live in story/siege.json.
import { createRng } from '@taledrop/game-kit';
import config from '../../story/siege.json' with { type: 'json' };

export type DoorId = 'west' | 'north' | 'hatch';
export type PostId = DoorId | 'generator' | 'mic';
export type CrewId = 'win' | 'dorrie' | 'lenny' | 'gordon' | 'cosmo';
export const DOORS: DoorId[] = ['west', 'north', 'hatch'];
export const POSTS: PostId[] = ['west', 'north', 'hatch', 'generator', 'mic'];
export const CREW_ORDER: CrewId[] = ['win', 'dorrie', 'gordon', 'lenny', 'cosmo'];

export type SiegeConfig = typeof config;
export const siegeConfig: SiegeConfig = config;

/** What the investigation and Thursday's work bring to the night. */
export interface Prep {
  crew: CrewId[];
  alfieTurned: boolean;
  timber: boolean;
  hose: boolean;
  bled: boolean;
  transmitterLive: boolean;
  queued: boolean;
}

export type Assignment = Partial<Record<CrewId, PostId | null>>;

export interface TurnEvent {
  kind: 'repelled' | 'damaged' | 'breach' | 'generator-down' | 'generator-up' | 'appeal' | 'appeal-complete' | 'fleet' | 'rout' | 'dawn' | 'cosmo';
  door?: DoorId;
  amount?: number;
  men?: number;
  defence?: number;
}

export interface SiegeState {
  turn: number; // 1-based; the turn about to be played
  rng: number; // saved PRNG state
  men: number;
  morale: number;
  damage: Record<DoorId, number>;
  genUp: boolean;
  sinceTended: number;
  appeal: number;
  fleetEta: number | null;
  cosmoSpoke: boolean;
  plan: Record<DoorId, number>;
  lastDefence: Record<DoorId, number>;
  history: TurnEvent[][];
  outcome: null | 'held' | 'fell';
  endReason: null | 'dawn' | 'rout' | 'fleet' | 'breach';
  /** Fleet answered at any point (even if it arrived after a breach). */
  fleetSailed: boolean;
}

export function crewStats(id: CrewId) {
  return config.crew[id];
}

export function availableCrew(flags: { has(f: string): boolean }): CrewId[] {
  return CREW_ORDER.filter((id) => {
    const needs = (config.crew[id] as { needs?: string }).needs;
    return !needs || flags.has(needs);
  });
}

export function doorOpen(door: DoorId, turn: number): boolean {
  return turn >= config.doors[door].opensOnTurn;
}

export function tendLimit(prep: Prep): number {
  return prep.bled ? config.generator.tendEveryIfBled : config.generator.tendEvery;
}

export function appealNeeded(prep: Prep): number {
  return prep.queued ? config.appeal.neededIfQueued : config.appeal.needed;
}

export function fleetTurns(prep: Prep): number {
  return prep.alfieTurned ? config.appeal.fleetTurnsIfAlfie : config.appeal.fleetTurns;
}

/** Fixed bonuses at a door before anyone stands there. */
export function fixedBonus(door: DoorId, prep: Prep, genUp: boolean, someoneThere: boolean): number {
  let b = (config.doors[door] as { base?: number }).base ?? 0;
  if (prep.timber) b += (config.barricade.doors as Partial<Record<DoorId, number>>)[door] ?? 0;
  if (prep.hose && door === config.hose.door && genUp && (someoneThere || !config.hose.needsCrew)) b += config.hose.bonus;
  return b;
}

/** The hose works on its door when it's rigged, the pump has power, and (if it needs one) someone is holding it. */
export function hoseLive(door: DoorId, a: Assignment, prep: Prep, genUp: boolean): boolean {
  if (!prep.hose || door !== config.hose.door || !genUp) return false;
  return !config.hose.needsCrew || (Object.values(a) as (PostId | null)[]).includes(door);
}

export function defenceAt(door: DoorId, a: Assignment, prep: Prep, genUp: boolean): number {
  let d = 0;
  let n = 0;
  for (const [id, post] of Object.entries(a) as [CrewId, PostId | null][]) {
    if (post === door) {
      d += config.crew[id].strength;
      n++;
    }
  }
  return d + fixedBonus(door, prep, genUp, n > 0);
}

function planTurn(s: SiegeState, prep: Prep): Record<DoorId, number> {
  const rng = createRng(s.rng);
  const plan: Record<DoorId, number> = { west: 0, north: 0, hatch: 0 };
  if (s.turn === 1) {
    plan[config.firstTurn.door as DoorId] = config.firstTurn.men;
  } else {
    const open = DOORS.filter((d) => doorOpen(d, s.turn));
    // Low morale: fewer men willing to climb.
    // They come up the ladder a few at a time.
    const climb = config.boarders.climb as number[];
    let committed = Math.min(s.men, climb[s.turn - 1] ?? s.men);
    if (s.morale <= 3) committed = Math.max(2, committed - 2);
    else if (s.morale <= 5) committed = Math.max(2, committed - 1);
    // Weakest-looking door draws the most men, with a seeded lean.
    const weight = open.map((d) => {
      const looked = s.lastDefence[d] - 2 * s.damage[d];
      return Math.exp(-looked / 2.2) * (0.55 + rng.next() * 0.9);
    });
    const total = weight.reduce((a, b) => a + b, 0);
    let left = committed;
    const raw = open.map((d, i) => ({ d, share: (weight[i] / total) * committed }));
    for (const r of raw) {
      const n = Math.floor(r.share);
      plan[r.d] = n;
      left -= n;
    }
    raw.sort((a, b) => (b.share % 1) - (a.share % 1));
    for (let i = 0; left > 0; i = (i + 1) % raw.length, left--) plan[raw[i].d]++;
  }
  s.rng = rng.state();
  return plan;
}

export function newSiege(prep: Prep, seed: number): SiegeState {
  const s: SiegeState = {
    turn: 1,
    rng: seed >>> 0,
    men: prep.alfieTurned ? config.boarders.menIfAlfieTurned : config.boarders.men,
    morale: config.boarders.morale,
    damage: { west: 0, north: 0, hatch: 0 },
    genUp: true,
    sinceTended: 0,
    appeal: 0,
    fleetEta: null,
    cosmoSpoke: false,
    plan: { west: 0, north: 0, hatch: 0 },
    lastDefence: { west: 0, north: 0, hatch: 0 },
    history: [],
    outcome: null,
    endReason: null,
    fleetSailed: false,
  };
  s.plan = planTurn(s, prep);
  return s;
}

/** True when this turn's plan is shown in exact numbers (floodlights on). */
export function exactIntel(s: SiegeState): boolean {
  return s.genUp;
}

/** The door most of them are heading for (what you can tell in the dark). */
export function mainThrust(s: SiegeState): DoorId {
  return DOORS.reduce((a, b) => (s.plan[b] > s.plan[a] ? b : a), 'west' as DoorId);
}

export function clockAt(turn: number): string {
  const start = Number(config.startTime.slice(0, 2)) * 60 + Number(config.startTime.slice(2));
  const m = start + (turn - 1) * config.minutesPerTurn;
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Drop assignments that aren't legal this turn (closed doors, unknown crew). */
export function sanitize(a: Assignment, prep: Prep, turn: number): Assignment {
  const out: Assignment = {};
  for (const id of prep.crew) {
    const p = a[id];
    if (!p) continue;
    if ((p === 'west' || p === 'north' || p === 'hatch') && !doorOpen(p, turn)) continue;
    out[id] = p;
  }
  return out;
}

export function resolveTurn(prev: SiegeState, assignment: Assignment, prep: Prep): SiegeState {
  if (prev.outcome) return prev;
  const s: SiegeState = structuredClone(prev);
  const a = sanitize(assignment, prep, s.turn);
  const events: TurnEvent[] = [];
  const genUpThisTurn = s.genUp;

  // Doors.
  for (const door of DOORS) {
    const d = defenceAt(door, a, prep, genUpThisTurn);
    s.lastDefence[door] = d;
    const p = s.plan[door];
    if (p <= 0) continue;
    if (p > d) {
      const dmg = p - d >= config.heavyMargin ? 2 : 1;
      s.damage[door] += dmg;
      events.push({ kind: 'damaged', door, amount: dmg, men: p, defence: d });
      if (s.damage[door] >= config.breachAt) {
        events.push({ kind: 'breach', door });
        s.outcome = 'fell';
        s.endReason = 'breach';
      }
    } else {
      let drop = d - p >= config.routMargin ? 2 : 1;
      // Men knocked back down the catwalk by the hose lose their nerve faster.
      if (hoseLive(door, a, prep, genUpThisTurn)) drop += config.hose.moraleHit;
      s.morale = Math.max(0, s.morale - drop);
      events.push({ kind: 'repelled', door, amount: drop, men: p, defence: d });
    }
  }

  // Microphone: the appeal only goes out while the transmitter has power.
  const atMic = (Object.entries(a) as [CrewId, PostId][]).filter(([, p]) => p === 'mic').map(([id]) => id);
  if (prep.transmitterLive && genUpThisTurn && atMic.length) {
    const voice = atMic.reduce((n, id) => n + config.crew[id].voice, 0);
    if (atMic.includes('cosmo') && !s.cosmoSpoke) {
      s.cosmoSpoke = true;
      events.push({ kind: 'cosmo' });
    }
    if (s.fleetEta === null && voice > 0) {
      s.appeal = Math.min(appealNeeded(prep), s.appeal + voice);
      events.push({ kind: 'appeal', amount: voice });
      if (s.appeal >= appealNeeded(prep)) {
        s.fleetEta = fleetTurns(prep);
        s.fleetSailed = true;
        events.push({ kind: 'appeal-complete' });
      }
    }
  }

  // Generator.
  const tended = Object.values(a).includes('generator');
  if (tended) {
    s.sinceTended = 0;
    if (!s.genUp) {
      s.genUp = true;
      events.push({ kind: 'generator-up' });
    }
  } else if (s.genUp) {
    s.sinceTended++;
    if (s.sinceTended >= tendLimit(prep)) {
      s.genUp = false;
      events.push({ kind: 'generator-down' });
    }
  }

  s.history.push(events);
  if (s.outcome) return s;

  if (s.morale <= 0) {
    s.outcome = 'held';
    s.endReason = 'rout';
    events.push({ kind: 'rout' });
    return s;
  }
  if (s.fleetEta !== null) {
    s.fleetEta--;
    if (s.fleetEta <= 0) {
      s.outcome = 'held';
      s.endReason = 'fleet';
      events.push({ kind: 'fleet' });
      return s;
    }
  }
  if (s.turn >= config.turns) {
    s.outcome = 'held';
    s.endReason = 'dawn';
    events.push({ kind: 'dawn' });
    return s;
  }
  s.turn++;
  s.plan = planTurn(s, prep);
  return s;
}

/**
 * A sensible player, used by the balance simulation and by the "suggest"
 * button: keep the generator alive, put voices on the microphone when the
 * doors can spare them, and cover the doors where they're pushing hardest.
 */
export function suggest(s: SiegeState, prep: Prep): Assignment {
  const a: Assignment = {};
  const free = new Set(prep.crew);
  const take = (id: CrewId, post: PostId) => {
    a[id] = post;
    free.delete(id);
  };
  const byStrength = () => [...free].sort((x, y) => config.crew[y].strength - config.crew[x].strength);
  const weakest = () => [...free].sort((x, y) => config.crew[x].strength - config.crew[y].strength)[0];

  const needGen = !s.genUp || s.sinceTended >= tendLimit(prep) - 1;
  if (needGen && free.size) take(weakest(), 'generator');

  const appealOpen = prep.transmitterLive && s.genUp && s.fleetEta === null;
  if (appealOpen && free.has('cosmo')) take('cosmo', 'mic');

  // Cover doors, biggest shortfall first.
  const open = DOORS.filter((d) => doorOpen(d, s.turn) && s.plan[d] > 0);
  for (let guard = 0; guard < 10 && free.size; guard++) {
    const short = open
      .map((d) => ({ d, gap: s.plan[d] - defenceAt(d, a, prep, s.genUp) }))
      .filter((x) => x.gap > 0)
      .sort((x, y) => y.gap - x.gap)[0];
    if (!short) break;
    const fighter = byStrength().find((id) => config.crew[id].strength > 0);
    if (!fighter) break;
    take(fighter, short.d);
  }
  if (appealOpen) {
    const voice = [...free].sort((x, y) => config.crew[y].voice - config.crew[x].voice)[0];
    if (voice && config.crew[voice].voice > 0) take(voice, 'mic');
  }
  // Anyone left stands at the most pressed door.
  const busiest = open.sort((x, y) => s.plan[y] - s.plan[x])[0];
  for (const id of free) if (busiest && config.crew[id].strength > 0) a[id] = busiest;
  return a;
}

export function randomAssignment(s: SiegeState, prep: Prep, rnd: () => number): Assignment {
  const a: Assignment = {};
  const options: (PostId | null)[] = [...POSTS, null];
  for (const id of prep.crew) a[id] = options[Math.floor(rnd() * options.length)];
  return sanitize(a, prep, s.turn);
}

export function play(prep: Prep, seed: number, policy: (s: SiegeState) => Assignment): SiegeState {
  let s = newSiege(prep, seed);
  while (!s.outcome) s = resolveTurn(s, policy(s), prep);
  return s;
}

/**
 * A human-ish player for the balance tests: the sensible plan, but each turn
 * there is a chance one person ends up somewhere less useful (misread the
 * plan, went to the wrong door, stayed too long at the generator).
 */
export function fallible(s: SiegeState, prep: Prep, rnd: () => number, slip = 0.35): Assignment {
  const a = suggest(s, prep);
  if (rnd() < slip && prep.crew.length) {
    const who = prep.crew[Math.floor(rnd() * prep.crew.length)];
    const options: (PostId | null)[] = [...POSTS, null];
    a[who] = options[Math.floor(rnd() * options.length)];
  }
  return sanitize(a, prep, s.turn);
}
