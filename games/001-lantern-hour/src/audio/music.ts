// The Lantern Hour's score, generated live through @taledrop/audio.
//
// Motifs
//   Halcyon ident (the station, the crew, home): D5 F#5 A5 B5 A5 on a
//     vibraphone-like voice. In Dorian tracks the F# drops to F natural.
//   Lantern (Cosmo): E5 D5 C5 A4, falling, on a soft square "celesta",
//     always placed a little late, off the beat.
//   Caravel (Stroud): a low B-flat against E, a tritone, on a brassy saw.
import { noiseBurst, tone, type SfxFn, type SynthSpec, type DrumSpec, type TrackSpec } from '@taledrop/audio';

const bars = (...b: string[]) => b.join(' | ');
const rest = (steps: number) => Array(steps).fill('.').join(' ');
const hold = (note: string, steps: number) => [note, ...Array(steps - 1).fill('_')].join(' ');

// ---------- instruments ----------
const pad: SynthSpec = {
  kind: 'synth',
  wave: 'sawtooth',
  unison: 3,
  spread: 14,
  env: { attack: 1.6, decay: 1.2, sustain: 0.7, release: 2.2 },
  filter: { type: 'lowpass', freq: 900, q: 0.4 },
  gain: 0.07,
};
const warmPad: SynthSpec = { ...pad, wave: 'triangle', filter: { type: 'lowpass', freq: 1400, q: 0.3 }, gain: 0.11 };
const bass: SynthSpec = {
  kind: 'synth',
  wave: 'triangle',
  sub: 0.5,
  env: { attack: 0.01, decay: 0.4, sustain: 0.6, release: 0.25 },
  filter: { type: 'lowpass', freq: 600 },
  gain: 0.3,
};
const vibes: SynthSpec = {
  kind: 'synth',
  wave: 'sine',
  env: { attack: 0.005, decay: 1.4, sustain: 0.0, release: 1.0 },
  vibrato: { rate: 5.5, depth: 6 },
  gain: 0.2,
};
const celesta: SynthSpec = {
  kind: 'synth',
  wave: 'square',
  env: { attack: 0.004, decay: 0.9, sustain: 0.05, release: 0.8 },
  filter: { type: 'lowpass', freq: 2200, q: 0.2 },
  gain: 0.07,
};
const brass: SynthSpec = {
  kind: 'synth',
  wave: 'sawtooth',
  unison: 2,
  spread: 10,
  env: { attack: 0.03, decay: 0.3, sustain: 0.5, release: 0.3 },
  filter: { type: 'lowpass', freq: 700, q: 2, envAmount: 1400, envDecay: 0.25 },
  gain: 0.12,
};
const drive: SynthSpec = {
  kind: 'synth',
  wave: 'sawtooth',
  sub: 0.4,
  env: { attack: 0.005, decay: 0.12, sustain: 0.3, release: 0.06 },
  filter: { type: 'lowpass', freq: 500, q: 3, envAmount: 900, envDecay: 0.08 },
  gain: 0.2,
};
const lead: SynthSpec = {
  kind: 'synth',
  wave: 'square',
  env: { attack: 0.01, decay: 0.2, sustain: 0.6, release: 0.2 },
  filter: { type: 'lowpass', freq: 2600, q: 0.7 },
  vibrato: { rate: 6, depth: 10, delay: 0.15 },
  gain: 0.09,
};
const pianoish: SynthSpec = {
  kind: 'synth',
  wave: 'triangle',
  env: { attack: 0.004, decay: 1.8, sustain: 0.0, release: 1.2 },
  filter: { type: 'lowpass', freq: 1800 },
  gain: 0.22,
};
const musicBox: SynthSpec = {
  kind: 'synth',
  wave: 'sine',
  env: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.5 },
  gain: 0.16,
};
const drum = (d: DrumSpec['drum'], gain = 0.6, tune?: number): DrumSpec => ({ kind: 'drum', drum: d, gain, tune });

// ---------- tracks ----------
export const tracks: Record<string, TrackSpec> = {
  title: {
    id: 'title',
    title: 'Title: Halcyon at night (D Dorian, 66)',
    meter: { bpm: 66, beatsPerBar: 4, stepsPerBeat: 2 },
    stems: [
      { id: 'pad', instrument: warmPad, reverb: 0.5, pattern: bars(hold('D3+F3+A3+E4', 8), hold('G2+B3+D4+A4', 8), hold('A2+E3+G3+C4', 8), hold('C3+E3+G3+D4', 8)) },
      { id: 'bass', instrument: bass, gain: 0.7, pattern: bars('D2 _ _ _ . . A2 .', 'G2 _ _ _ . . D2 .', 'A2 _ _ _ . . E2 .', 'C2 _ _ _ G2 _ C2 .') },
      { id: 'ident', instrument: vibes, reverb: 0.6, pan: 0.2, pattern: bars(rest(8), 'D5 . F5 . A5 . B5 _', 'A5 _ _ _ . . . .', rest(8), rest(8), 'D5 . F5 . A5 . B5 _', 'C6 _ A5 _ _ _ . .', rest(8)) },
    ],
  },
  fort: {
    id: 'fort',
    title: 'Fort by day (D Dorian, 78)',
    meter: { bpm: 78, beatsPerBar: 4, stepsPerBeat: 2 },
    swing: 0.12,
    stems: [
      { id: 'pad', instrument: warmPad, gain: 0.8, reverb: 0.4, pattern: bars(hold('D3+F3+A3+C4', 8), hold('G3+B3+D4', 8), hold('D3+F3+A3+C4', 8), hold('C3+E3+G3+B3', 8)) },
      { id: 'bass', instrument: bass, pattern: bars('D2 . . D2 A2 . C3 .', 'G2 . . G2 D3 . B2 .', 'D2 . . D2 A2 . F2 .', 'C2 . . C2 G2 . A2 .') },
      { id: 'vibes', instrument: vibes, reverb: 0.45, pan: -0.15, pattern: bars('D5 . F5 . A5 . B5 .', 'A5 _ . . . . . .', '. . D5 . F5 . A5 .', 'G5 _ E5 _ . . . .', 'F5 . A5 . B5 . D6 .', 'C6 _ A5 _ . . . .', 'D5 . F5 . A5 . G5 .', 'F5 _ D5 _ _ _ . .') },
      { id: 'shaker', instrument: drum('shaker', 0.35), pan: 0.3, pattern: bars('. x? . x . x? . x', '. x? . x . x? . x', '. x? . x . x? . x', '. x? . x x? x? . x') },
    ],
  },
  night: {
    id: 'night',
    title: 'Night watch (A Aeolian, 60)',
    meter: { bpm: 60, beatsPerBar: 4, stepsPerBeat: 2 },
    stems: [
      { id: 'pad', instrument: pad, reverb: 0.6, pattern: bars(hold('A2+E3+B3+C4', 8), hold('F2+C3+E3+A3', 8), hold('D3+F3+A3+C4', 8), hold('E2+B2+D3+G3', 8)) },
      { id: 'sub', instrument: { ...bass, wave: 'sine', sub: 0.2 }, gain: 0.8, pattern: bars(hold('A1', 8), hold('F1', 8), hold('D2', 8), hold('E1', 8)) },
      { id: 'lantern', instrument: celesta, reverb: 0.7, pan: 0.25, pattern: bars(rest(8), '. E5 _ D5 _ . C5 _', '_ . A4 _ _ _ . .', rest(8), rest(8), '. E5 _ D5 _ . C5 _', '_ . D5 _ B4 _ _ .', rest(8)) },
      { id: 'rim', instrument: drum('rim', 0.25), pan: -0.3, pattern: bars('. . . . x? . . .', '. . . . x? . . x?', '. . . . x? . . .', '. . . . x? . . .') },
    ],
  },
  tension: {
    id: 'tension',
    title: 'Tension (B Phrygian, 92)',
    meter: { bpm: 92, beatsPerBar: 4, stepsPerBeat: 4 },
    stems: [
      { id: 'drone', instrument: pad, gain: 0.9, reverb: 0.5, pattern: bars(hold('B2+F#3', 16), hold('B2+F#3+C4', 16), hold('B2+F#3', 16), hold('A2+E3+C4', 16)) },
      { id: 'pulse', instrument: { ...bass, wave: 'sawtooth', filter: { type: 'lowpass', freq: 420, q: 2 } }, gain: 0.55, pattern: bars('B1 . B1 . B1 . B1 . B1 . B1 . C2 . B1 .', 'B1 . B1 . B1 . B1 . C2 . C2 . B1 . B1 .', 'B1 . B1 . B1 . B1 . B1 . B1 . C2 . B1 .', 'A1 . A1 . A1 . A1 . C2 . B1 . C2 . B1 .') },
      { id: 'ticks', instrument: drum('hat', 0.22), pan: 0.35, pattern: bars('x . x? . x . x? . x . x? . x . x? x?', 'x . x? . x . x? . x . x? . x x? x? .', 'x . x? . x . x? . x . x? . x . x? x?', 'x . x? . x . x? . x x? x? x? x . x .') },
      { id: 'caravel', instrument: brass, reverb: 0.3, pan: -0.2, pattern: bars(rest(16), rest(12) + ' Bb2+E3 _ _ .', rest(16), 'Bb2+E3 _ _ _ ' + rest(4) + ' Bb2+E3 _ . . ' + rest(4)) },
    ],
  },
  boarding: {
    id: 'boarding',
    title: 'The boarding (E Phrygian dominant, 152)',
    meter: { bpm: 152, beatsPerBar: 4, stepsPerBeat: 4 },
    levels: { lead: 0, stabs: 0.35 },
    stems: [
      { id: 'kick', instrument: drum('kick', 0.8, 55), pattern: bars('x . . . x . . x . . x . x . . .', 'x . . . x . . x . . x . x . x .') },
      { id: 'snare', instrument: drum('snare', 0.45), pattern: bars('. . . . x . . . . . . . x . . x?', '. . . . x . . . . . . . x . x? x') },
      { id: 'hats', instrument: drum('hat', 0.25), pan: 0.3, pattern: bars('x x? x x? x x? x x? x x? x x? x x? x x?') },
      { id: 'bass', instrument: drive, pattern: bars('E2 E2 E3 E2 E2 E2 E3 E2 F2 F2 F3 F2 E2 E2 E3 E2', 'E2 E2 E3 E2 E2 E2 E3 E2 D2 D2 D3 D2 F2 F2 G#2 F2') },
      { id: 'stabs', instrument: brass, pan: -0.25, reverb: 0.25, pattern: bars('E3+G#3+B3 _ . . . . E3+G#3+B3 . . . . . F3+A3+C4 _ . .', 'E3+G#3+B3 _ . . . . E3+G#3+B3 . . . . . D3+F3+A3 _ G#3+B3+D4 .') },
      { id: 'lead', instrument: lead, reverb: 0.3, pan: 0.15, pattern: bars('E5 _ _ . G#5 _ . . B5 _ _ . C6 _ B5 _', 'A5 _ G#5 _ F5 _ E5 _ _ _ . . . . . .', 'E5 _ _ . G#5 _ . . B5 _ _ . C6 _ D6 _', 'C6 _ B5 _ A5 _ G#5 _ E5 _ _ _ _ _ . .') },
    ],
  },
  dawn: {
    id: 'dawn',
    title: 'Dawn: the Lantern Hour (D Mixolydian to D major, 96)',
    meter: { bpm: 96, beatsPerBar: 4, stepsPerBeat: 2 },
    stems: [
      { id: 'pad', instrument: warmPad, reverb: 0.5, pattern: bars(hold('D3+F#3+A3', 8), hold('C3+E3+G3', 8), hold('G2+B2+D3+G3', 8), hold('D3+F#3+A3', 8), hold('D3+F#3+A3', 8), hold('C3+E3+G3', 8), hold('A2+C#3+E3+A3', 8), hold('D3+F#3+A3+D4', 8)) },
      { id: 'bass', instrument: bass, pattern: bars('D2 _ . D2 A2 _ . .', 'C2 _ . C2 G2 _ . .', 'G2 _ . G2 D3 _ . .', 'D2 _ . D2 A2 _ F#2 .', 'D2 _ . D2 A2 _ . .', 'C2 _ . C2 G2 _ . .', 'A2 _ . A2 E2 _ C#3 .', 'D2 _ _ _ D2 _ _ _') },
      { id: 'ident', instrument: vibes, reverb: 0.55, pattern: bars('D5 . F#5 . A5 . B5 _', 'A5 _ _ _ G5 . E5 .', 'D5 . G5 . B5 . D6 _', 'C6 _ A5 _ _ _ . .', 'D5 . F#5 . A5 . B5 _', 'A5 _ _ _ G5 . E5 .', 'C#5 . E5 . A5 . C#6 _', 'D6 _ _ _ _ _ . .') },
      { id: 'shaker', instrument: drum('shaker', 0.3), pattern: bars('x? . x . x? . x .') },
    ],
  },
  held: {
    id: 'held',
    title: 'Holding the Fort (D Dorian, 70)',
    meter: { bpm: 70, beatsPerBar: 4, stepsPerBeat: 2 },
    stems: [
      { id: 'pad', instrument: warmPad, reverb: 0.55, pattern: bars(hold('D3+F3+A3+C4', 8), hold('Bb2+D3+F3+A3', 8), hold('G2+B2+D3+F3', 8), hold('A2+E3+G3', 8)) },
      { id: 'bass', instrument: bass, gain: 0.7, pattern: bars(hold('D2', 8), hold('Bb1', 8), hold('G1', 8), hold('A1', 8)) },
      { id: 'ident', instrument: vibes, reverb: 0.7, pattern: bars('D5 . F5 . A5 _ _ _', rest(8), rest(8), '. . E5 . G5 _ _ _', 'D5 . F5 . A5 _ _ _', rest(8), rest(8), rest(8)) },
    ],
  },
  deadair: {
    id: 'deadair',
    title: 'Dead Air (D minor, 54)',
    meter: { bpm: 54, beatsPerBar: 4, stepsPerBeat: 2 },
    stems: [
      { id: 'piano', instrument: pianoish, reverb: 0.6, pattern: bars('D3 . A3 . D4 . F4 .', 'Bb2 . F3 . Bb3 . D4 .', 'G2 . D3 . G3 . Bb3 .', 'A2 . E3 . A3 . C#4 .') },
      { id: 'lantern', instrument: celesta, gain: 0.8, reverb: 0.8, pattern: bars(rest(8), '. . A5 _ _ G5 _ _', '_ . F5 _ _ _ D5 _', '_ _ _ _ . . . .', rest(8), rest(8), rest(8), rest(8)) },
    ],
  },
  handover: {
    id: 'handover',
    title: 'The Quiet Hand-over (F Lydian, 72)',
    meter: { bpm: 72, beatsPerBar: 3, stepsPerBeat: 2 },
    stems: [
      { id: 'box', instrument: musicBox, reverb: 0.5, pan: 0.2, pattern: bars('F5 . A5 . C6 .', 'B5 _ A5 . G5 .', 'F5 . A5 . C6 .', 'E6 _ _ . . .', 'D6 . C6 . B5 .', 'A5 _ G5 . . .', 'F5 . C5 . A5 .', 'F5 _ _ _ . .') },
      { id: 'pad', instrument: { ...pad, spread: 26, gain: 0.06 }, reverb: 0.6, pattern: bars(hold('F3+A3+C4+E4', 6), hold('G3+B3+D4', 6), hold('F3+A3+C4+E4', 6), hold('C3+E3+G3+B3', 6)) },
    ],
  },
};

export const TRACK_IDS = Object.keys(tracks);

/** Map a scene's `music:` header to a track, or null for silence. */
export function trackFor(id: string | null): TrackSpec | null {
  if (!id || id === 'silence') return null;
  return tracks[id] ?? null;
}

// ---------- sound effects ----------
export const sfx: Record<string, SfxFn> = {
  key(ctx, out, t) {
    noiseBurst(ctx, out, { time: t, decay: 0.035, gain: 0.16, type: 'highpass', freq: 2400 });
    tone(ctx, out, { freq: 190, to: 120, type: 'triangle', time: t, decay: 0.05, gain: 0.12 });
  },
  lock(ctx, out, t) {
    tone(ctx, out, { freq: 1318.5, type: 'sine', time: t, decay: 1.6, gain: 0.14 });
    tone(ctx, out, { freq: 2637, type: 'sine', time: t, decay: 0.9, gain: 0.04 });
    tone(ctx, out, { freq: 1975.5, type: 'sine', time: t + 0.09, decay: 1.2, gain: 0.06 });
  },
  item(ctx, out, t) {
    tone(ctx, out, { freq: 880, type: 'triangle', time: t, decay: 0.35, gain: 0.12 });
    tone(ctx, out, { freq: 1318.5, type: 'triangle', time: t + 0.11, decay: 0.6, gain: 0.12 });
  },
  discovery(ctx, out, t) {
    tone(ctx, out, { freq: 659.3, type: 'square', time: t, decay: 0.25, gain: 0.05, filter: 2000 });
    tone(ctx, out, { freq: 587.3, type: 'square', time: t + 0.16, decay: 0.25, gain: 0.05, filter: 2000 });
    tone(ctx, out, { freq: 523.3, type: 'square', time: t + 0.32, decay: 0.25, gain: 0.05, filter: 2000 });
    tone(ctx, out, { freq: 440, type: 'square', time: t + 0.5, decay: 0.7, gain: 0.05, filter: 2000 });
  },
  damage(ctx, out, t) {
    tone(ctx, out, { freq: 90, to: 38, type: 'sine', time: t, decay: 0.45, gain: 0.5 });
    noiseBurst(ctx, out, { time: t, decay: 0.25, gain: 0.25, type: 'lowpass', freq: 500 });
  },
  repelled(ctx, out, t) {
    tone(ctx, out, { freq: 523, type: 'square', time: t, decay: 0.6, gain: 0.05, filter: 3000 });
    tone(ctx, out, { freq: 787, type: 'square', time: t, decay: 0.5, gain: 0.035, filter: 3000 });
    noiseBurst(ctx, out, { time: t, decay: 0.06, gain: 0.1, type: 'bandpass', freq: 3200, q: 4 });
  },
  success(ctx, out, t) {
    const n = [587.3, 740, 880, 987.8, 880];
    n.forEach((f, i) => tone(ctx, out, { freq: f, type: 'sine', time: t + i * 0.13, decay: 0.7, gain: 0.1 }));
  },
  failure(ctx, out, t) {
    tone(ctx, out, { freq: 440, type: 'triangle', time: t, decay: 0.5, gain: 0.14 });
    tone(ctx, out, { freq: 370, type: 'triangle', time: t + 0.28, decay: 0.9, gain: 0.14 });
  },
  wheel(ctx, out, t) {
    noiseBurst(ctx, out, { time: t, decay: 0.02, gain: 0.12, type: 'bandpass', freq: 3800, q: 6 });
  },
  rattle(ctx, out, t) {
    for (let i = 0; i < 3; i++) noiseBurst(ctx, out, { time: t + i * 0.05, decay: 0.04, gain: 0.12, type: 'bandpass', freq: 1800, q: 3 });
  },
};

export const SFX_IDS = Object.keys(sfx);
