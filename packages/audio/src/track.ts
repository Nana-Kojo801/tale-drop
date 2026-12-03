import { parsePattern, type NoteEvent } from './pattern.ts';
import type { InstrumentSpec } from './voices.ts';
import type { Meter } from './timing.ts';

export interface StemSpec {
  id: string;
  instrument: InstrumentSpec;
  /** Pattern notation (see parsePattern) or pre-built events. */
  pattern: string | { events: NoteEvent[]; length: number };
  /** Stem gain before game-state levels, 0..1. */
  gain?: number;
  /** Reverb send, 0..1. */
  reverb?: number;
  /** Stereo position -1..1. */
  pan?: number;
}

export interface TrackSpec {
  id: string;
  title?: string;
  meter: Meter;
  stems: StemSpec[];
  /** Initial per-stem level (0..1). Missing stems start at 1. */
  levels?: Record<string, number>;
  /** Overall track gain, 0..1. */
  gain?: number;
  /** Swing amount for odd steps, 0..0.5 of a step. */
  swing?: number;
}

export interface CompiledStem {
  id: string;
  instrument: InstrumentSpec;
  /** step -> events starting on that step */
  byStep: Map<number, NoteEvent[]>;
  length: number;
  gain: number;
  reverb: number;
  pan: number;
}

export interface CompiledTrack {
  spec: TrackSpec;
  stems: CompiledStem[];
  /** Longest stem loop, used for "bars in this track". */
  length: number;
}

export function compileTrack(spec: TrackSpec): CompiledTrack {
  const stems = spec.stems.map((s) => {
    const parsed = typeof s.pattern === 'string' ? parsePattern(s.pattern) : s.pattern;
    if (parsed.length === 0) throw new Error(`Stem "${s.id}" in track "${spec.id}" is empty`);
    const byStep = new Map<number, NoteEvent[]>();
    for (const e of parsed.events) {
      const list = byStep.get(e.step) ?? [];
      list.push(e);
      byStep.set(e.step, list);
    }
    return {
      id: s.id,
      instrument: s.instrument,
      byStep,
      length: parsed.length,
      gain: s.gain ?? 1,
      reverb: s.reverb ?? 0,
      pan: s.pan ?? 0,
    };
  });
  const ids = new Set<string>();
  for (const s of stems) {
    if (ids.has(s.id)) throw new Error(`Duplicate stem id "${s.id}" in track "${spec.id}"`);
    ids.add(s.id);
  }
  return { spec, stems, length: Math.max(...stems.map((s) => s.length)) };
}
