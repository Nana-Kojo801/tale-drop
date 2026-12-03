import { compileTrack, type CompiledTrack, type TrackSpec } from './track.ts';
import { barDuration, midiToFreq, nextBarTime, stepDuration, stepsToSchedule } from './timing.ts';
import { makeImpulse, playDrum, playSynth } from './voices.ts';

interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export interface AudioPrefs {
  volume: number;
  muted: boolean;
}

export interface EngineOptions {
  /** Defaults to window.localStorage when available. */
  store?: Store;
  storageKey?: string;
  /** Starting volume for players with no saved preference. Kept modest. */
  defaultVolume?: number;
  lookahead?: number;
  intervalMs?: number;
}

export interface PlayOptions {
  levels?: Record<string, number>;
  /** Crossfade length in bars of the incoming track. */
  fadeBars?: number;
  /** Start right away instead of waiting for the next bar line. */
  immediate?: boolean;
}

interface Playing {
  track: CompiledTrack;
  origin: number;
  nextStep: number;
  out: GainNode;
  stemGains: Map<string, GainNode>;
  stemOuts: Map<string, AudioNode>;
  stopAt: number | null;
}

export type SfxFn = (ctx: AudioContext, out: AudioNode, time: number) => void;

const listenersKey = Symbol('listeners');

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBusNode: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private reverbIn: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private playing: Playing[] = [];
  private prefs: AudioPrefs;
  private readonly opts: Required<Omit<EngineOptions, 'store'>> & { store?: Store };
  private [listenersKey] = new Set<(p: AudioPrefs & { unlocked: boolean }) => void>();
  private compiled = new Map<string, CompiledTrack>();
  private hidden = false;
  private visibilityHandler = () => this.onVisibility();

  constructor(opts: EngineOptions = {}) {
    this.opts = {
      storageKey: opts.storageKey ?? 'taledrop:audio',
      defaultVolume: opts.defaultVolume ?? 0.55,
      lookahead: opts.lookahead ?? 0.15,
      intervalMs: opts.intervalMs ?? 40,
      store: opts.store,
    };
    this.prefs = this.loadPrefs();
  }

  // ---------- preferences ----------
  private store(): Store | null {
    if (this.opts.store) return this.opts.store;
    try {
      return (globalThis as { localStorage?: Store }).localStorage ?? null;
    } catch {
      return null;
    }
  }

  private loadPrefs(): AudioPrefs {
    const fallback = { volume: this.opts.defaultVolume, muted: false };
    try {
      const raw = this.store()?.getItem(this.opts.storageKey);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        volume: typeof p.volume === 'number' ? Math.min(1, Math.max(0, p.volume)) : fallback.volume,
        muted: typeof p.muted === 'boolean' ? p.muted : false,
      };
    } catch {
      return fallback;
    }
  }

  private savePrefs() {
    try {
      this.store()?.setItem(this.opts.storageKey, JSON.stringify(this.prefs));
    } catch {
      /* ignore */
    }
  }

  get volume() {
    return this.prefs.volume;
  }
  get muted() {
    return this.prefs.muted;
  }
  get unlocked() {
    return this.ctx !== null && this.ctx.state !== 'closed';
  }

  subscribe(fn: (p: AudioPrefs & { unlocked: boolean }) => void): () => void {
    this[listenersKey].add(fn);
    fn({ ...this.prefs, unlocked: this.unlocked });
    return () => this[listenersKey].delete(fn);
  }

  private emit() {
    for (const fn of this[listenersKey]) fn({ ...this.prefs, unlocked: this.unlocked });
  }

  setVolume(v: number) {
    this.prefs.volume = Math.min(1, Math.max(0, v));
    this.applyMaster();
    this.savePrefs();
    this.emit();
  }

  setMuted(m: boolean) {
    this.prefs.muted = m;
    this.applyMaster();
    this.savePrefs();
    this.emit();
  }

  toggleMute() {
    this.setMuted(!this.prefs.muted);
  }

  private applyMaster() {
    if (!this.ctx || !this.master) return;
    // Perceptual curve: squared slider.
    const target = this.prefs.muted ? 0 : this.prefs.volume * this.prefs.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  // ---------- lifecycle ----------
  /**
   * Must be called from a user gesture handler (click, keydown, touchend).
   * Creates the context on first call; later calls just resume it.
   */
  unlock(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const Ctor =
        (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      const ctx = new Ctor({ latencyHint: 'playback' });
      this.ctx = ctx;
      this.buildGraph(ctx);
      document.addEventListener('visibilitychange', this.visibilityHandler);
      this.hidden = document.visibilityState === 'hidden';
    }
    if (this.ctx.state === 'suspended' && !this.hidden) void this.ctx.resume();
    this.ensureTimer();
    this.emit();
    return true;
  }

  private buildGraph(ctx: AudioContext) {
    // music + sfx -> master volume -> glue compressor -> brickwall-ish limiter -> out
    const master = ctx.createGain();
    master.gain.value = 0;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -20;
    glue.knee.value = 12;
    glue.ratio.value = 3;
    glue.attack.value = 0.02;
    glue.release.value = 0.25;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    const trim = ctx.createGain();
    trim.gain.value = 0.85;
    master.connect(glue).connect(limiter).connect(trim).connect(ctx.destination);

    const music = ctx.createGain();
    music.gain.value = 0.8;
    music.connect(master);
    const sfx = ctx.createGain();
    sfx.gain.value = 0.9;
    sfx.connect(master);

    const reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(ctx, 2.6, 3.2);
    const reverbIn = ctx.createGain();
    reverbIn.gain.value = 1;
    const reverbOut = ctx.createGain();
    reverbOut.gain.value = 0.35;
    reverbIn.connect(reverb).connect(reverbOut).connect(music);

    this.master = master;
    this.musicBus = music;
    this.sfxBusNode = sfx;
    this.reverb = reverb;
    this.reverbIn = reverbIn;
    this.applyMaster();
  }

  private onVisibility() {
    if (!this.ctx) return;
    this.hidden = document.visibilityState === 'hidden';
    if (this.hidden) {
      this.stopTimer();
      void this.ctx.suspend();
    } else {
      void this.ctx.resume().then(() => {
        // Re-anchor playing tracks so they continue from the next bar instead of
        // trying to catch up on everything that "should" have played.
        const ctx = this.ctx!;
        for (const p of this.playing) {
          const m = p.track.spec.meter;
          const restart = nextBarTime(ctx.currentTime, p.origin, m, 0.05);
          p.nextStep = Math.round((restart - p.origin) / stepDuration(m));
        }
        this.ensureTimer();
      });
    }
  }

  private ensureTimer() {
    if (this.timer || this.hidden || this.playing.length === 0) return;
    this.timer = setInterval(() => this.tick(), this.opts.intervalMs);
    this.tick();
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** The context and buses for game-specific live sounds (radio static, drones). */
  get buses(): { ctx: AudioContext; music: AudioNode; sfx: AudioNode; reverb: AudioNode } | null {
    if (!this.ctx || !this.musicBus || !this.sfxBusNode || !this.reverbIn) return null;
    return { ctx: this.ctx, music: this.musicBus, sfx: this.sfxBusNode, reverb: this.reverbIn };
  }

  // ---------- music ----------
  private compile(spec: TrackSpec): CompiledTrack {
    let c = this.compiled.get(spec.id);
    if (!c || c.spec !== spec) {
      c = compileTrack(spec);
      this.compiled.set(spec.id, c);
    }
    return c;
  }

  get currentTrackId(): string | null {
    const live = this.playing.filter((p) => p.stopAt === null);
    return live.length ? live[live.length - 1].track.spec.id : null;
  }

  /**
   * Starts a track. If something is already playing, the new track enters on
   * the next bar line of the old one and the two crossfade over `fadeBars`.
   */
  play(spec: TrackSpec, opts: PlayOptions = {}) {
    const track = this.compile(spec);
    if (this.currentTrackId === spec.id) {
      if (opts.levels) this.setLevels(opts.levels);
      return;
    }
    if (!this.ctx || !this.musicBus || !this.reverbIn) {
      // Not unlocked yet: remember the request so the first gesture starts it.
      this.pending = { spec, opts };
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const current = this.playing.find((p) => p.stopAt === null);
    const fadeBars = opts.fadeBars ?? 1;
    let start: number;
    if (!current || opts.immediate) start = now + 0.06;
    else start = nextBarTime(now, current.origin, current.track.spec.meter, 0.08);

    const fadeTime = current ? Math.max(0.4, barDuration(spec.meter) * fadeBars) : 1.2;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.setValueAtTime(0, start);
    out.gain.linearRampToValueAtTime(spec.gain ?? 0.8, start + fadeTime);
    out.connect(this.musicBus);

    const stemGains = new Map<string, GainNode>();
    const stemOuts = new Map<string, AudioNode>();
    const levels = { ...(spec.levels ?? {}), ...(opts.levels ?? {}) };
    for (const s of track.stems) {
      const level = ctx.createGain();
      level.gain.value = levels[s.id] ?? 1;
      const g = ctx.createGain();
      g.gain.value = s.gain;
      let node: AudioNode = g;
      if (s.pan && typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.value = s.pan;
        g.connect(p);
        node = p;
      }
      node.connect(level);
      level.connect(out);
      if (s.reverb > 0) {
        const send = ctx.createGain();
        send.gain.value = s.reverb;
        level.connect(send).connect(this.reverbIn);
      }
      stemGains.set(s.id, level);
      stemOuts.set(s.id, g);
    }

    if (current) {
      for (const p of this.playing) {
        if (p.stopAt !== null) continue;
        p.out.gain.cancelScheduledValues(start);
        p.out.gain.setValueAtTime(p.out.gain.value || spec.gain || 0.8, start);
        p.out.gain.linearRampToValueAtTime(0, start + fadeTime);
        p.stopAt = start + fadeTime;
      }
    }

    this.playing.push({ track, origin: start, nextStep: 0, out, stemGains, stemOuts, stopAt: null });
    this.ensureTimer();
  }

  private pending: { spec: TrackSpec; opts: PlayOptions } | null = null;

  /** Plays whatever was requested before the context existed. Call after unlock(). */
  flushPending() {
    if (this.pending && this.ctx) {
      const p = this.pending;
      this.pending = null;
      this.play(p.spec, p.opts);
    }
  }

  /** Fades stems of the current track to new levels over `seconds`. */
  setLevels(levels: Record<string, number>, seconds = 1.5) {
    if (!this.ctx) {
      if (this.pending) this.pending.opts.levels = { ...(this.pending.opts.levels ?? {}), ...levels };
      return;
    }
    const now = this.ctx.currentTime;
    const p = this.playing.find((x) => x.stopAt === null);
    if (!p) return;
    for (const [id, v] of Object.entries(levels)) {
      const g = p.stemGains.get(id);
      if (!g) continue;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(Math.max(0, v), now + seconds);
    }
  }

  stop(fadeSeconds = 1.5) {
    this.pending = null;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const p of this.playing) {
      if (p.stopAt !== null && p.stopAt <= now + fadeSeconds) continue;
      p.out.gain.cancelScheduledValues(now);
      p.out.gain.setValueAtTime(p.out.gain.value, now);
      p.out.gain.linearRampToValueAtTime(0, now + fadeSeconds);
      p.stopAt = now + fadeSeconds;
    }
  }

  private tick() {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const p of this.playing) {
      const m = p.track.spec.meter;
      const steps = stepsToSchedule(p.nextStep, p.origin, now, this.opts.lookahead, m);
      const sd = stepDuration(m);
      const swing = (p.track.spec.swing ?? 0) * sd;
      for (const { index, time } of steps) {
        if (p.stopAt !== null && time >= p.stopAt) break;
        const t = index % 2 === 1 ? time + swing : time;
        for (const stem of p.track.stems) {
          const events = stem.byStep.get(index % stem.length);
          if (!events) continue;
          const out = p.stemOuts.get(stem.id)!;
          for (const e of events) {
            if (stem.instrument.kind === 'drum') {
              playDrum(ctx, out, stem.instrument, t, e.velocity);
            } else {
              for (const n of e.notes) playSynth(ctx, out, stem.instrument, midiToFreq(n), t, e.length * sd, e.velocity);
            }
          }
        }
        p.nextStep = index + 1;
      }
    }
    // Drop finished tracks.
    const done = this.playing.filter((p) => p.stopAt !== null && p.stopAt + 0.5 < now);
    for (const p of done) {
      try {
        p.out.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.playing = this.playing.filter((p) => !done.includes(p));
    if (this.playing.length === 0) this.stopTimer();
  }

  // ---------- sound effects ----------
  sfx(fn: SfxFn) {
    if (!this.ctx || !this.sfxBusNode || this.ctx.state !== 'running') return;
    fn(this.ctx, this.sfxBusNode, this.ctx.currentTime + 0.005);
  }

  /** Tear down completely (tests, hot reload). */
  dispose() {
    this.stopTimer();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.visibilityHandler);
    void this.ctx?.close();
    this.ctx = null;
    this.playing = [];
  }
}

export function createAudioEngine(opts?: EngineOptions) {
  return new AudioEngine(opts);
}
