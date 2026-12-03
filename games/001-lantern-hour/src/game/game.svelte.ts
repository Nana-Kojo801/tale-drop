// The game controller: story state, saves, checkpoints, the siege and the
// receiver's tuning, behind one reactive object the UI reads from.
import {
  choose as kitChoose,
  evalCond,
  fromSerializable,
  newGame as kitNewGame,
  parseCond,
  takeBranch,
  toSerializable,
  visibleChoices,
  visibleParagraphs,
  type ChoiceView,
  type GameState,
  type LiveState,
  type Scene,
} from '@taledrop/game-kit';
import { createSaveSlot, createSettings, writeCarryover, type KeyValueStore } from '@taledrop/save';
import { story, signals, type RangeId } from '../story.ts';
import { availableCrew, newSiege, resolveTurn, type Assignment, type Prep, type SiegeState } from '../siege/rules.ts';

export const SLUG = '001-lantern-hour';
export const SAVE_VERSION = 1;

export interface LogEntry {
  scene: string;
  time?: string;
  place?: string;
  paras: string[];
  choice?: string;
}

export interface Tuning {
  range: RangeId;
  freq: Record<RangeId, number>;
}

export interface SaveData {
  state: GameState;
  log: LogEntry[];
  checkpoint: { state: GameState; log: LogEntry[]; music: string | null } | null;
  siege: SiegeState | null;
  siegeSeed: number;
  tuning: Tuning;
  heardEver: string[];
  music: string | null;
  playMs: number;
}

const DEFAULT_TUNING: Tuning = { range: 'medium', freq: { long: 225, medium: 1000, ship: 2400 } };
const KEEP_LOG = 4;

function isSave(d: unknown): d is SaveData {
  const x = d as SaveData;
  return !!x && typeof x === 'object' && !!x.state && typeof x.state.scene === 'string' && Array.isArray(x.log) && !!x.tuning;
}

export type Phase = 'title' | 'playing' | 'ending' | 'credits';

export const CARRYOVER_FLAGS = [
  'station_survived',
  'stroud_took_transmitter',
  'cosmo_found',
  'cosmo_on_air',
  'fleet_answered',
  'fane_exposed',
  'gordon_stood_with_win',
  'alfie_turned',
  'win_took_money',
  'lantern_code_known',
  'win_stayed_on',
] as const;

export function carryoverFlags(s: LiveState): Record<string, boolean> {
  const f = (n: string) => s.flags.has(n);
  return {
    station_survived: f('station_survived'),
    stroud_took_transmitter: f('stroud_took_transmitter'),
    cosmo_found: f('cosmo_found'),
    cosmo_on_air: f('cosmo_on_air'),
    fleet_answered: f('fleet_answered'),
    fane_exposed: f('fane_exposed') || (f('station_survived') && f('gordon_ally') && f('transmitter_live')),
    gordon_stood_with_win: f('gordon_ally'),
    alfie_turned: f('alfie_turned'),
    win_took_money: f('win_took_money'),
    lantern_code_known: f('code_solved'),
    win_stayed_on: f('win_stayed_on'),
  };
}

export function prepFrom(s: LiveState): Prep {
  return {
    crew: availableCrew(s.flags),
    alfieTurned: s.flags.has('alfie_turned'),
    timber: s.items.has('timber'),
    hose: s.flags.has('hose_rigged'),
    bled: s.flags.has('fixed_generator_well'),
    transmitterLive: s.flags.has('transmitter_live'),
    queued: s.flags.has('queue_ready'),
  };
}

/** Which siege exit the night's result takes. */
export function siegeBranch(result: SiegeState, s: LiveState): string {
  if (result.outcome === 'fell') return 'fell';
  const live = s.flags.has('transmitter_live');
  if (result.fleetSailed && result.cosmoSpoke && live && s.flags.has('cosmo_aboard')) return 'held_lantern';
  if (result.fleetSailed && live) return 'held_fleet';
  return 'held';
}

export class Game {
  phase = $state<Phase>('title');
  /** Bumped on every state change; views read it to re-render. */
  version = $state(0);
  /** Increments on every new log entry (scene entered), for animations and focus. */
  entryNo = $state(0);
  log = $state<LogEntry[]>([]);
  siege = $state<SiegeState | null>(null);
  tuning = $state<Tuning>(structuredClone(DEFAULT_TUNING));
  heardEver = $state<string[]>([]);
  music = $state<string | null>(null);
  loadNote = $state<string | null>(null);
  settings = $state({ textSize: 1, speed: 1, endings: '' });

  live: LiveState = kitNewGame(story);
  private checkpoint: SaveData['checkpoint'] = null;
  private siegeSeed = 1;
  private playMs = 0;
  private clockFrom = 0;
  private slot;
  private prefs;

  constructor(store?: KeyValueStore) {
    this.slot = createSaveSlot<SaveData>({ slug: SLUG, version: SAVE_VERSION, validate: isSave, store });
    this.prefs = createSettings(SLUG, { textSize: 1, speed: 1, endings: '' }, store);
    this.settings = this.prefs.load();
  }

  // ---------- reading ----------
  get scene(): Scene {
    void this.version;
    return story.scenes[this.live.scene];
  }
  get paragraphs(): string[] {
    void this.version;
    return visibleParagraphs(this.scene, this.live).map((p) => p.text);
  }
  get choices(): ChoiceView[] {
    void this.version;
    return visibleChoices(this.scene, this.live);
  }
  has(flag: string): boolean {
    void this.version;
    return this.live.flags.has(flag);
  }
  hasItem(item: string): boolean {
    void this.version;
    return this.live.items.has(item);
  }
  check(cond: string | undefined): boolean {
    void this.version;
    if (!cond) return true;
    return evalCond(parseCond(cond), this.live);
  }
  get items(): string[] {
    void this.version;
    return [...this.live.items];
  }
  get endingsFound(): string[] {
    return this.settings.endings ? this.settings.endings.split(',') : [];
  }
  get hasSave(): boolean {
    return this.slot.exists();
  }

  /** Signals on the air in the current dial scene, with "heard" state. */
  get onAir(): { id: string; freq: number; width: number; strength: number; range: RangeId }[] {
    void this.version;
    const sc = this.scene;
    if (sc.mechanic !== 'dial') return [];
    return sc.branches
      .filter((b) => b.id.startsWith('sig:') && evalCond(b.if, this.live))
      .map((b) => {
        const id = b.id.slice(4);
        const s = signals[id];
        return { id, freq: s.freq, width: s.width, strength: s.strength, range: s.range };
      });
  }

  // ---------- lifecycle ----------
  /** Look at the save without starting. Returns what the title screen should offer. */
  inspect(): 'empty' | 'ok' | 'reset' {
    return this.slot.load().status;
  }

  continueGame(): boolean {
    const res = this.slot.load();
    if (res.status !== 'ok') {
      if (res.status === 'reset') this.loadNote = 'Your old save couldn’t be read by this version, so the log starts fresh.';
      this.newGame();
      return false;
    }
    const d = res.data;
    const live = fromSerializable(story, d.state);
    if (!live) {
      this.loadNote = 'Your save pointed at a page that no longer exists, so the log starts fresh.';
      this.newGame();
      return false;
    }
    this.live = live;
    this.log = d.log ?? [];
    this.checkpoint = d.checkpoint ?? null;
    this.siege = d.siege ?? null;
    this.siegeSeed = d.siegeSeed ?? 1;
    this.tuning = d.tuning ?? structuredClone(DEFAULT_TUNING);
    this.heardEver = d.heardEver ?? [];
    this.music = d.music ?? null;
    this.playMs = d.playMs ?? 0;
    this.clockFrom = Date.now();
    this.phase = this.scene.ending ? 'ending' : 'playing';
    this.version++;
    return true;
  }

  newGame() {
    this.live = kitNewGame(story);
    this.log = [];
    this.siege = null;
    this.siegeSeed = (Date.now() & 0xffff) + 1;
    this.tuning = structuredClone(DEFAULT_TUNING);
    this.heardEver = [];
    this.music = null;
    this.playMs = 0;
    this.clockFrom = Date.now();
    this.checkpoint = null;
    this.phase = 'playing';
    this.afterEnter();
  }

  restartFromCheckpoint() {
    if (!this.checkpoint) return this.newGame();
    const live = fromSerializable(story, this.checkpoint.state);
    if (!live) return this.newGame();
    this.live = live;
    this.log = this.checkpoint.log;
    this.music = this.checkpoint.music;
    this.siege = null;
    this.phase = 'playing';
    this.version++;
    this.persist();
  }

  get checkpointScene(): Scene | null {
    void this.version;
    return this.checkpoint ? story.scenes[this.checkpoint.state.scene] ?? null : null;
  }

  // ---------- moving ----------
  private snapshotEntry(choice?: string): LogEntry {
    const sc = this.scene;
    return { scene: sc.id, time: sc.time, place: sc.place, paras: this.paragraphs, choice };
  }

  choose(view: ChoiceView) {
    if (!view.enabled) return;
    const entry = this.snapshotEntry(view.choice.text);
    kitChoose(story, this.live, view.choice);
    this.log = [...this.log, entry].slice(-KEEP_LOG);
    this.afterEnter();
  }

  branch(id: string, label?: string) {
    const entry = this.snapshotEntry(label);
    const before = this.live.scene;
    if (!takeBranch(story, this.live, id)) return false;
    if (this.live.scene !== before) this.log = [...this.log, entry].slice(-KEEP_LOG);
    if (id.startsWith('sig:')) {
      const sig = id.slice(4);
      if (!this.heardEver.includes(sig)) this.heardEver = [...this.heardEver, sig];
    }
    this.afterEnter();
    return true;
  }

  private afterEnter() {
    const sc = this.scene;
    if (sc.music) this.music = sc.music;
    if (sc.mechanic === 'siege' && (!this.siege || this.siege.outcome)) {
      this.siegeSeed = (this.siegeSeed * 1103515245 + 12345) >>> 0;
      this.siege = newSiege(prepFrom(this.live), this.siegeSeed);
    }
    if (sc.checkpoint) {
      this.checkpoint = { state: toSerializable(this.live), log: [...this.log], music: this.music };
    }
    if (sc.ending) {
      this.recordEnding(sc.ending);
      this.phase = 'ending';
    }
    this.entryNo++;
    this.version++;
    this.persist();
  }

  private recordEnding(id: string) {
    writeCarryover(SLUG, {
      completedAt: new Date().toISOString(),
      ending: id,
      playMinutes: this.minutesPlayed(),
      flags: carryoverFlags(this.live),
    });
    if (!this.endingsFound.includes(id)) this.updateSettings({ endings: [...this.endingsFound, id].join(',') });
  }

  minutesPlayed(): number {
    return Math.round((this.playMs + (this.clockFrom ? Date.now() - this.clockFrom : 0)) / 60000);
  }

  // ---------- the siege ----------
  get prep(): Prep {
    void this.version;
    return prepFrom(this.live);
  }

  siegeTurn(a: Assignment) {
    if (!this.siege || this.siege.outcome) return;
    this.siege = resolveTurn($state.snapshot(this.siege) as SiegeState, a, this.prep);
    this.persist();
  }

  finishSiege() {
    if (!this.siege?.outcome) return;
    const result = $state.snapshot(this.siege) as SiegeState;
    const id = siegeBranch(result, this.live);
    const labels: Record<string, string> = {
      held_lantern: 'Held until the boats came, and Cosmo spoke',
      held_fleet: 'Held until the boats came',
      held: 'Held until they gave up',
      fell: 'The door went',
    };
    this.branch(id, labels[id]);
  }

  // ---------- receiver, settings ----------
  setTuning(t: Tuning) {
    this.tuning = t;
    this.persistSoon();
  }

  updateSettings(p: Partial<{ textSize: number; speed: number; endings: string }>) {
    this.settings = this.prefs.update(p);
  }

  private timer: ReturnType<typeof setTimeout> | null = null;
  private persistSoon() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.persist();
    }, 600);
  }

  persist() {
    if (this.phase === 'title') return;
    const now = Date.now();
    if (this.clockFrom) {
      this.playMs += now - this.clockFrom;
      this.clockFrom = now;
    }
    const data: SaveData = {
      state: toSerializable(this.live),
      log: $state.snapshot(this.log) as LogEntry[],
      checkpoint: this.checkpoint,
      siege: this.siege ? ($state.snapshot(this.siege) as SiegeState) : null,
      siegeSeed: this.siegeSeed,
      tuning: $state.snapshot(this.tuning) as Tuning,
      heardEver: [...this.heardEver],
      music: this.music,
      playMs: this.playMs,
    };
    this.slot.save(data);
  }

  /** Called when the tab hides, so the clock doesn't count time away. */
  pauseClock() {
    this.persist();
    this.clockFrom = 0;
  }
  resumeClock() {
    if (!this.clockFrom) this.clockFrom = Date.now();
  }
}
