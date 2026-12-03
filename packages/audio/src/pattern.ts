import { noteToMidi } from './timing.ts';

export interface NoteEvent {
  /** Step index inside the stem's loop. */
  step: number;
  /** MIDI note numbers. Drums use an empty array. */
  notes: number[];
  /** Length in steps. */
  length: number;
  /** 0..1 */
  velocity: number;
}

/**
 * Compact pattern notation, one token per grid step, whitespace separated.
 * Bar lines `|` are ignored and only help the eye.
 *
 *   .        rest
 *   _        hold the previous note one more step
 *   D4       note
 *   D4+F4+A4 chord
 *   x        drum hit (for drum stems)
 *   suffix ! accent (velocity 1), suffix ? ghost (velocity 0.45), default 0.75
 *
 * Example: "D4 _ . F#4 | A4! _ _ ."
 */
export function parsePattern(src: string): { events: NoteEvent[]; length: number } {
  const tokens = src.split(/\s+/).filter((t) => t && t !== '|');
  const events: NoteEvent[] = [];
  let last: NoteEvent | null = null;
  tokens.forEach((tok, step) => {
    if (tok === '.') {
      last = null;
      return;
    }
    if (tok === '_') {
      if (!last) throw new Error(`Hold "_" at step ${step} has nothing to hold in "${src}"`);
      last.length += 1;
      return;
    }
    let velocity = 0.75;
    let body = tok;
    if (body.endsWith('!')) {
      velocity = 1;
      body = body.slice(0, -1);
    } else if (body.endsWith('?')) {
      velocity = 0.45;
      body = body.slice(0, -1);
    }
    const notes = body.toLowerCase() === 'x' ? [] : body.split('+').map(noteToMidi);
    last = { step, notes, length: 1, velocity };
    events.push(last);
  });
  return { events, length: tokens.length };
}

/** Transpose every note of a pattern by semitones. */
export function transpose(events: NoteEvent[], semitones: number): NoteEvent[] {
  return events.map((e) => ({ ...e, notes: e.notes.map((n) => n + semitones) }));
}
