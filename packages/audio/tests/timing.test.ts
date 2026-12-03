import { describe, expect, it } from 'vitest';
import {
  barDuration,
  nextBarTime,
  stepDuration,
  stepIndexAt,
  stepsToSchedule,
  noteToMidi,
  midiToFreq,
  parsePattern,
  compileTrack,
} from '../src/index.ts';

const m120 = { bpm: 120, beatsPerBar: 4, stepsPerBeat: 4 };

describe('timing math', () => {
  it('computes step and bar lengths', () => {
    expect(stepDuration(m120)).toBeCloseTo(0.125);
    expect(barDuration(m120)).toBeCloseTo(2);
    expect(barDuration({ bpm: 90, beatsPerBar: 3, stepsPerBeat: 2 })).toBeCloseTo(2);
  });

  it('finds the next bar line, including exact boundaries and pre-origin times', () => {
    expect(nextBarTime(0.5, 1, m120)).toBe(1);
    expect(nextBarTime(1, 1, m120)).toBe(1);
    expect(nextBarTime(1.0000001, 1, m120)).toBeCloseTo(1); // float noise stays on the line
    expect(nextBarTime(1.2, 1, m120)).toBeCloseTo(3);
    expect(nextBarTime(4.99, 1, m120)).toBeCloseTo(5);
    // minLead pushes a too-close bar line one bar later
    expect(nextBarTime(2.95, 1, m120, 0.1)).toBeCloseTo(5);
  });

  it('maps time to step index', () => {
    expect(stepIndexAt(1, 1, m120)).toBe(0);
    expect(stepIndexAt(1.125, 1, m120)).toBe(1);
    expect(stepIndexAt(1.124, 1, m120)).toBe(0);
  });

  it('schedules only the lookahead window and never into the past', () => {
    const first = stepsToSchedule(0, 10, 10, 0.3, m120);
    expect(first.map((s) => s.index)).toEqual([0, 1, 2]);
    // the scheduler stalled for a second: resume from "now", not from step 3
    const late = stepsToSchedule(3, 10, 11, 0.2, m120);
    expect(late[0].index).toBe(8);
    expect(late.every((s) => s.time >= 11 - 1e-9)).toBe(true);
    expect(stepsToSchedule(0, 10, 9, 0.5, m120)).toEqual([]);
  });

  it('converts note names', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#3')).toBe(54);
    expect(noteToMidi('Bb2')).toBe(46);
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(() => noteToMidi('H2')).toThrow();
  });
});

describe('pattern notation', () => {
  it('parses notes, holds, rests, chords and accents', () => {
    const p = parsePattern('D4 _ . F#4+A4! | x? . . .');
    expect(p.length).toBe(8);
    expect(p.events[0]).toEqual({ step: 0, notes: [62], length: 2, velocity: 0.75 });
    expect(p.events[1]).toEqual({ step: 3, notes: [66, 69], length: 1, velocity: 1 });
    expect(p.events[2]).toEqual({ step: 4, notes: [], length: 1, velocity: 0.45 });
  });

  it('rejects a hold with nothing to hold', () => {
    expect(() => parsePattern('. _')).toThrow();
  });

  it('compiles tracks and catches duplicate stems', () => {
    const inst = { kind: 'drum', drum: 'hat' } as const;
    const t = compileTrack({ id: 't', meter: m120, stems: [{ id: 'a', instrument: inst, pattern: 'x . x .' }, { id: 'b', instrument: inst, pattern: 'x . . . . . . .' }] });
    expect(t.length).toBe(8);
    expect(() => compileTrack({ id: 't', meter: m120, stems: [{ id: 'a', instrument: inst, pattern: 'x' }, { id: 'a', instrument: inst, pattern: 'x' }] })).toThrow();
  });
});
