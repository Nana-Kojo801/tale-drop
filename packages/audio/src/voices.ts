/**
 * Voice builders. Each schedules nodes at an exact AudioContext time and
 * disconnects them when done, so nothing lingers between notes.
 */

export interface Envelope {
  attack: number;
  decay: number;
  /** 0..1 of peak */
  sustain: number;
  release: number;
}

export interface SynthSpec {
  kind: 'synth';
  wave: OscillatorType;
  /** Extra detuned oscillators for width; cents spread between them. */
  unison?: number;
  spread?: number;
  /** Octave-down sine under the main voice, 0..1. */
  sub?: number;
  env: Envelope;
  filter?: { type: BiquadFilterType; freq: number; q?: number; envAmount?: number; envDecay?: number };
  vibrato?: { rate: number; depth: number; delay?: number };
  /** Pitch glide from this many semitones below, in seconds. */
  glide?: { from: number; time: number };
  gain?: number;
}

export type DrumKind = 'kick' | 'snare' | 'hat' | 'openhat' | 'tom' | 'rim' | 'shaker' | 'thump';

export interface DrumSpec {
  kind: 'drum';
  drum: DrumKind;
  /** Base pitch for tuned drums (kick, tom) in Hz. */
  tune?: number;
  gain?: number;
}

export type InstrumentSpec = SynthSpec | DrumSpec;

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buf = noiseCache.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    // Deterministic noise so renders are repeatable.
    let s = 0x2f6b1e3d;
    for (let i = 0; i < d.length; i++) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      d[i] = ((s >>> 0) / 4294967296) * 2 - 1;
    }
    noiseCache.set(ctx, buf);
  }
  return buf;
}

function cleanup(nodes: AudioNode[], src: AudioScheduledSourceNode) {
  src.onended = () => {
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        /* already gone */
      }
    }
  };
}

export function playSynth(
  ctx: BaseAudioContext,
  out: AudioNode,
  spec: SynthSpec,
  freq: number,
  time: number,
  duration: number,
  velocity = 0.75,
): void {
  const { env } = spec;
  const peak = (spec.gain ?? 0.3) * velocity;
  const vca = ctx.createGain();
  vca.gain.setValueAtTime(0, time);
  vca.gain.linearRampToValueAtTime(peak, time + env.attack);
  vca.gain.setTargetAtTime(peak * env.sustain, time + env.attack, Math.max(0.005, env.decay / 3));
  const relStart = time + Math.max(duration, env.attack + 0.01);
  vca.gain.setValueAtTime(peak * env.sustain, relStart);
  vca.gain.cancelAndHoldAtTime?.(relStart);
  vca.gain.setTargetAtTime(0, relStart, Math.max(0.005, env.release / 4));
  const end = relStart + env.release + 0.05;

  let head: AudioNode = vca;
  const nodes: AudioNode[] = [vca];
  if (spec.filter) {
    const f = ctx.createBiquadFilter();
    f.type = spec.filter.type;
    f.Q.value = spec.filter.q ?? 0.7;
    const base = spec.filter.freq;
    if (spec.filter.envAmount) {
      f.frequency.setValueAtTime(base + spec.filter.envAmount, time);
      f.frequency.setTargetAtTime(base, time + 0.005, Math.max(0.01, (spec.filter.envDecay ?? 0.2) / 3));
    } else {
      f.frequency.setValueAtTime(base, time);
    }
    f.connect(vca);
    head = f;
    nodes.push(f);
  }
  vca.connect(out);

  const count = Math.max(1, spec.unison ?? 1);
  const spread = spec.spread ?? 8;
  const voiceGain = 1 / Math.sqrt(count);
  let lastOsc: OscillatorNode | null = null;
  const lfo = spec.vibrato ? ctx.createOscillator() : null;
  const lfoGain = spec.vibrato ? ctx.createGain() : null;
  if (lfo && lfoGain && spec.vibrato) {
    lfo.frequency.value = spec.vibrato.rate;
    const delay = spec.vibrato.delay ?? 0;
    lfoGain.gain.setValueAtTime(0, time);
    lfoGain.gain.linearRampToValueAtTime(spec.vibrato.depth, time + delay + 0.001);
    lfo.connect(lfoGain);
    lfo.start(time);
    lfo.stop(end);
    nodes.push(lfo, lfoGain);
  }
  const addOsc = (type: OscillatorType, f0: number, detune: number, level: number) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.detune.value = detune;
    if (spec.glide) {
      o.frequency.setValueAtTime(f0 * Math.pow(2, -spec.glide.from / 12), time);
      o.frequency.exponentialRampToValueAtTime(f0, time + spec.glide.time);
    } else {
      o.frequency.setValueAtTime(f0, time);
    }
    if (lfoGain) lfoGain.connect(o.detune);
    const g = ctx.createGain();
    g.gain.value = level;
    o.connect(g).connect(head);
    o.start(time);
    o.stop(end);
    nodes.push(o, g);
    lastOsc = o;
  };
  for (let i = 0; i < count; i++) {
    const det = count === 1 ? 0 : -spread + (2 * spread * i) / (count - 1);
    addOsc(spec.wave, freq, det, voiceGain);
  }
  if (spec.sub) addOsc('sine', freq / 2, 0, spec.sub);
  if (lastOsc) cleanup(nodes, lastOsc);
}

export function playDrum(ctx: BaseAudioContext, out: AudioNode, spec: DrumSpec, time: number, velocity = 0.75): void {
  const level = (spec.gain ?? 0.5) * velocity;
  const vca = ctx.createGain();
  vca.connect(out);
  const nodes: AudioNode[] = [vca];

  const noise = (hp: number, lp: number | null, decay: number, amp: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    let tail: AudioNode = f;
    src.connect(f);
    if (lp) {
      const l = ctx.createBiquadFilter();
      l.type = 'lowpass';
      l.frequency.value = lp;
      f.connect(l);
      tail = l;
      nodes.push(l);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp * level, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    tail.connect(g).connect(vca);
    const offset = (time * 7.31) % 1.5;
    src.start(time, offset);
    src.stop(time + decay + 0.02);
    nodes.push(src, f, g);
    return src;
  };
  const tone = (type: OscillatorType, f0: number, f1: number, sweep: number, decay: number, amp: number) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), time + sweep);
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp * level, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    o.connect(g).connect(vca);
    o.start(time);
    o.stop(time + decay + 0.02);
    nodes.push(o, g);
    return o;
  };

  let last: AudioScheduledSourceNode;
  switch (spec.drum) {
    case 'kick': {
      const t = spec.tune ?? 52;
      tone('sine', t * 3, t, 0.09, 0.32, 1);
      last = tone('triangle', t * 6, t * 2, 0.02, 0.03, 0.25);
      break;
    }
    case 'thump': {
      const t = spec.tune ?? 60;
      last = tone('sine', t * 1.8, t, 0.06, 0.5, 0.9);
      break;
    }
    case 'snare':
      tone('triangle', 220, 160, 0.05, 0.1, 0.5);
      last = noise(1200, 9000, 0.17, 0.7);
      break;
    case 'hat':
      last = noise(7500, null, 0.035, 0.35);
      break;
    case 'openhat':
      last = noise(6500, null, 0.22, 0.28);
      break;
    case 'shaker':
      last = noise(4500, 11000, 0.06, 0.25);
      break;
    case 'tom': {
      const t = spec.tune ?? 110;
      last = tone('sine', t * 1.6, t, 0.12, 0.35, 0.9);
      break;
    }
    case 'rim':
      last = tone('square', 1700, 1500, 0.01, 0.025, 0.25);
      break;
  }
  cleanup(nodes, last!);
}

/** Exponentially decaying stereo noise: a cheap, convincing room. */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.4, decay = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  let s = 0x1234567;
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      const r = ((s >>> 0) / 4294967296) * 2 - 1;
      d[i] = r * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

/** One-off tone for sound effects. */
export function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  o: {
    freq: number;
    to?: number;
    type?: OscillatorType;
    time: number;
    attack?: number;
    decay: number;
    gain?: number;
    filter?: number;
  },
): void {
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, o.time);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, o.time + o.decay);
  const g = ctx.createGain();
  const a = o.attack ?? 0.004;
  g.gain.setValueAtTime(0, o.time);
  g.gain.linearRampToValueAtTime(o.gain ?? 0.2, o.time + a);
  g.gain.exponentialRampToValueAtTime(0.0001, o.time + a + o.decay);
  const nodes: AudioNode[] = [osc, g];
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.filter;
    osc.connect(f).connect(g);
    nodes.push(f);
  } else {
    osc.connect(g);
  }
  g.connect(out);
  osc.start(o.time);
  osc.stop(o.time + a + o.decay + 0.05);
  cleanup(nodes, osc);
}

/** One-off filtered noise burst for sound effects. */
export function noiseBurst(
  ctx: BaseAudioContext,
  out: AudioNode,
  o: { time: number; decay: number; gain?: number; type?: BiquadFilterType; freq?: number; q?: number; to?: number },
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.freq ?? 2000, o.time);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, o.time + o.decay);
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(o.gain ?? 0.2, o.time);
  g.gain.exponentialRampToValueAtTime(0.0001, o.time + o.decay);
  src.connect(f).connect(g).connect(out);
  src.start(o.time, (o.time * 3.7) % 1.5);
  src.stop(o.time + o.decay + 0.05);
  cleanup([src, f, g], src);
}
