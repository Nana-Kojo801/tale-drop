import { describe, expect, it } from 'vitest';
import { compileTrack, stepsPerBar } from '@taledrop/audio';
import { tracks } from '../src/audio/music.ts';
import { story } from './helpers.ts';

describe('score', () => {
  it('every track compiles and every stem loops on a whole bar', () => {
    for (const t of Object.values(tracks)) {
      const c = compileTrack(t);
      for (const s of c.stems) expect(s.length % stepsPerBar(t.meter), `${t.id}/${s.id}`).toBe(0);
    }
  });
  it('the boarding cue is clearly faster and driven', () => {
    const others = Object.values(tracks).filter((t) => t.id !== 'boarding');
    expect(tracks.boarding.meter.bpm).toBeGreaterThan(Math.max(...others.map((t) => t.meter.bpm)) + 40);
    expect(tracks.boarding.stems.some((s) => s.instrument.kind === 'drum' && s.instrument.drum === 'kick')).toBe(true);
  });
  it('every music header in the story names a track or silence', async () => {
    const { story: s } = await story();
    for (const sc of Object.values(s.scenes)) if (sc.music) expect(sc.music === 'silence' || sc.music in tracks, sc.id).toBe(true);
  });
});
