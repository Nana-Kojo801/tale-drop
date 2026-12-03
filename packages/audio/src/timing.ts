/** Pure musical-time math. No Web Audio here, so it is easy to test. */

export interface Meter {
  bpm: number;
  beatsPerBar: number;
  /** Grid resolution. 4 means sixteenth notes in 4/4. */
  stepsPerBeat: number;
}

export function secondsPerBeat(bpm: number): number {
  if (!(bpm > 0)) throw new Error(`bpm must be positive, got ${bpm}`);
  return 60 / bpm;
}

export function stepDuration(m: Meter): number {
  return secondsPerBeat(m.bpm) / m.stepsPerBeat;
}

export function barDuration(m: Meter): number {
  return secondsPerBeat(m.bpm) * m.beatsPerBar;
}

export function stepsPerBar(m: Meter): number {
  return m.beatsPerBar * m.stepsPerBeat;
}

const EPS = 1e-6;

/**
 * Time of the first bar line at or after `now`, for a grid that began at `origin`.
 * If `now` is before the origin, the origin itself is the next bar line.
 * `minLead` pushes the answer to a later bar when the next one is too close
 * to schedule safely.
 */
export function nextBarTime(now: number, origin: number, m: Meter, minLead = 0): number {
  const bar = barDuration(m);
  const target = now + minLead;
  if (target <= origin + EPS) return origin;
  const bars = Math.ceil((target - origin) / bar - EPS);
  return origin + bars * bar;
}

/** Index of the step sounding at `time` (floor), for a grid starting at `origin`. */
export function stepIndexAt(time: number, origin: number, m: Meter): number {
  return Math.floor((time - origin) / stepDuration(m) + EPS);
}

export function stepTime(index: number, origin: number, m: Meter): number {
  return origin + index * stepDuration(m);
}

/**
 * The lookahead window: which steps should be scheduled now.
 * Returns every step index >= `fromStep` whose start time is before
 * `now + lookahead`. The caller remembers the next unscheduled step.
 */
export function stepsToSchedule(
  fromStep: number,
  origin: number,
  now: number,
  lookahead: number,
  m: Meter,
  maxSteps = 256,
): { index: number; time: number }[] {
  const out: { index: number; time: number }[] = [];
  const horizon = now + lookahead;
  // Never schedule into the past: skip steps that are already late by more than one step.
  let i = Math.max(fromStep, stepIndexAt(now, origin, m));
  while (out.length < maxSteps) {
    const t = stepTime(i, origin, m);
    if (t >= horizon) break;
    out.push({ index: i, time: t });
    i += 1;
  }
  return out;
}

const NOTE_OFFSETS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** "C4" -> 60, "F#3" -> 54, "Bb2" -> 46. Throws on nonsense so typos surface at compose time. */
export function noteToMidi(name: string): number {
  const m = /^([A-Ga-g])([#b]{0,2})(-?\d)$/.exec(name.trim());
  if (!m) throw new Error(`Not a note name: "${name}"`);
  let n = NOTE_OFFSETS[m[1].toLowerCase()];
  for (const ch of m[2]) n += ch === '#' ? 1 : -1;
  return (Number(m[3]) + 1) * 12 + n;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}
