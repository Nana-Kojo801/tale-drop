import { describe, expect, it } from 'vitest';
import {
  createSaveSlot,
  memoryStore,
  readCarryover,
  writeCarryover,
  readParentFlags,
  createSettings,
  CARRYOVER_KEY,
} from '../src/index.ts';

const fixedNow = () => new Date('2026-01-08T12:00:00Z');

describe('save slot', () => {
  it('round-trips data under the taledrop key', () => {
    const store = memoryStore();
    const slot = createSaveSlot<{ scene: string }>({ slug: '001-test', version: 1, store, now: fixedNow });
    expect(slot.load()).toEqual({ status: 'empty' });
    slot.save({ scene: 'dock' });
    expect(Object.keys(store.dump())).toEqual(['taledrop:001-test:save']);
    expect(slot.load()).toEqual({ status: 'ok', data: { scene: 'dock' }, savedAt: '2026-01-08T12:00:00.000Z' });
  });

  it('migrates old saves step by step and persists the upgrade', () => {
    const store = memoryStore({
      'taledrop:g:save': JSON.stringify({ version: 1, savedAt: 'x', data: { at: 'pier' } }),
    });
    const slot = createSaveSlot<{ scene: string; items: string[]; hp: number }>({
      slug: 'g',
      version: 3,
      store,
      migrations: {
        1: (d) => ({ scene: d.at, items: [] }),
        2: (d) => ({ ...d, hp: 10 }),
      },
    });
    const res = slot.load();
    expect(res).toEqual({ status: 'ok', data: { scene: 'pier', items: [], hp: 10 }, savedAt: 'x', migratedFrom: 1 });
    expect(JSON.parse(store.getItem('taledrop:g:save')!).version).toBe(3);
  });

  it('resets instead of crashing on garbage, missing migrations, newer versions and failing migrations', () => {
    const cases: Record<string, string> = {
      garbage: '{not json',
      noEnvelope: JSON.stringify({ hello: 1 }),
      newer: JSON.stringify({ version: 9, savedAt: 'x', data: {} }),
      gap: JSON.stringify({ version: 1, savedAt: 'x', data: {} }),
    };
    for (const raw of Object.values(cases)) {
      const store = memoryStore({ 'taledrop:g:save': raw });
      const slot = createSaveSlot({ slug: 'g', version: 3, store, migrations: { 2: (d) => d } });
      expect(slot.load().status).toBe('reset');
    }
    const throwing = createSaveSlot({
      slug: 'g',
      version: 2,
      store: memoryStore({ 'taledrop:g:save': JSON.stringify({ version: 1, savedAt: 'x', data: null }) }),
      migrations: {
        1: () => {
          throw new Error('boom');
        },
      },
    });
    expect(throwing.load().status).toBe('reset');
  });

  it('rejects data that fails the shape check', () => {
    const store = memoryStore({ 'taledrop:g:save': JSON.stringify({ version: 1, savedAt: 'x', data: { scene: 4 } }) });
    const slot = createSaveSlot<{ scene: string }>({
      slug: 'g',
      version: 1,
      store,
      validate: (d): d is { scene: string } => typeof (d as any)?.scene === 'string',
    });
    expect(slot.load().status).toBe('reset');
  });

  it('survives a store that throws on every call', () => {
    const angry = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('denied');
      },
      removeItem() {
        throw new Error('denied');
      },
    };
    const slot = createSaveSlot({ slug: 'g', version: 1, store: angry });
    expect(slot.load()).toEqual({ status: 'empty' });
    expect(slot.save({})).toBe(false);
    expect(() => slot.clear()).not.toThrow();
    expect(slot.exists()).toBe(false);
  });
});

describe('carryover', () => {
  it('writes the documented shape and keeps other games', () => {
    const store = memoryStore();
    writeCarryover('000-a', { completedAt: 't0', ending: 'x', playMinutes: 10, flags: { a: true } }, store);
    writeCarryover('001-b', { completedAt: 't1', ending: 'y', playMinutes: 93.6, flags: { b: 2 } }, store);
    const raw = JSON.parse(store.getItem(CARRYOVER_KEY)!);
    expect(raw).toEqual({
      version: 1,
      games: {
        '000-a': { completedAt: 't0', ending: 'x', playMinutes: 10, flags: { a: true } },
        '001-b': { completedAt: 't1', ending: 'y', playMinutes: 94, flags: { b: 2 } },
      },
    });
  });

  it('drops malformed entries and tolerates corrupt files', () => {
    const store = memoryStore({ [CARRYOVER_KEY]: JSON.stringify({ games: { ok: { completedAt: 't', ending: 'e', playMinutes: 1, flags: {} }, bad: { ending: 3 } } }) });
    expect(Object.keys(readCarryover(store).games)).toEqual(['ok']);
    expect(readCarryover(memoryStore({ [CARRYOVER_KEY]: 'nope' })).games).toEqual({});
  });

  it('fills sequel defaults for missing or mistyped parent flags', () => {
    const store = memoryStore();
    writeCarryover('001-p', { completedAt: 't', ending: 'good', playMinutes: 1, flags: { alive: false, count: 'x' } }, store);
    const read = readParentFlags('001-p', { alive: true, count: 3, extra: 'z' }, store);
    expect(read).toEqual({ fromSave: true, ending: 'good', flags: { alive: false, count: 3, extra: 'z' } });
    expect(readParentFlags('nope', { alive: true }, store)).toEqual({ fromSave: false, ending: null, flags: { alive: true } });
  });
});

describe('settings', () => {
  it('merges stored values over defaults by type', () => {
    const store = memoryStore({ 'taledrop:g:settings': JSON.stringify({ size: 'huge', speed: 2, junk: 1 }) });
    const s = createSettings('g', { size: 3, speed: 1, sound: true }, store);
    expect(s.load()).toEqual({ size: 3, speed: 2, sound: true });
    expect(s.update({ sound: false })).toEqual({ size: 3, speed: 2, sound: false });
  });
});
