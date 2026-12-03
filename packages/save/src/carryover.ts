import { defaultStore, safeParse, safeWrite, type KeyValueStore } from './storage.ts';

export const CARRYOVER_KEY = 'taledrop:carryover';
export const CARRYOVER_VERSION = 1;

export type FlagValue = boolean | number | string;

export interface CarryoverRecord {
  completedAt: string;
  ending: string;
  playMinutes: number;
  flags: Record<string, FlagValue>;
}

export interface CarryoverFile {
  version: number;
  games: Record<string, CarryoverRecord>;
}

function empty(): CarryoverFile {
  return { version: CARRYOVER_VERSION, games: {} };
}

function isRecord(v: unknown): v is CarryoverRecord {
  if (typeof v !== 'object' || v === null) return false;
  const r = v as CarryoverRecord;
  return (
    typeof r.ending === 'string' &&
    typeof r.completedAt === 'string' &&
    typeof r.playMinutes === 'number' &&
    typeof r.flags === 'object' &&
    r.flags !== null
  );
}

/** Reads the shared carryover file. Corrupt or unknown data yields an empty file, never a throw. */
export function readCarryover(store: KeyValueStore = defaultStore()): CarryoverFile {
  let raw: string | null = null;
  try {
    raw = store.getItem(CARRYOVER_KEY);
  } catch {
    return empty();
  }
  const parsed = safeParse(raw) as Partial<CarryoverFile> | undefined;
  if (!parsed || typeof parsed !== 'object' || typeof parsed.games !== 'object' || parsed.games === null) {
    return empty();
  }
  const games: Record<string, CarryoverRecord> = {};
  for (const [slug, rec] of Object.entries(parsed.games)) {
    if (isRecord(rec)) games[slug] = rec;
  }
  return { version: CARRYOVER_VERSION, games };
}

export function getCarryover(slug: string, store: KeyValueStore = defaultStore()): CarryoverRecord | null {
  return readCarryover(store).games[slug] ?? null;
}

/**
 * Records a finished run. The latest completion wins, which matches what a
 * sequel should read: the ending the player most recently chose.
 */
export function writeCarryover(
  slug: string,
  record: CarryoverRecord,
  store: KeyValueStore = defaultStore(),
): boolean {
  const file = readCarryover(store);
  file.games[slug] = {
    completedAt: record.completedAt,
    ending: record.ending,
    playMinutes: Math.max(0, Math.round(record.playMinutes)),
    flags: { ...record.flags },
  };
  return safeWrite(store, CARRYOVER_KEY, file);
}

/**
 * Reads a parent game's flags for a sequel, falling back to the sequel's
 * default canon for every flag the player has no data for.
 */
export function readParentFlags<T extends Record<string, FlagValue>>(
  parentSlug: string,
  defaults: T,
  store: KeyValueStore = defaultStore(),
): { fromSave: boolean; ending: string | null; flags: T } {
  const rec = getCarryover(parentSlug, store);
  if (!rec) return { fromSave: false, ending: null, flags: { ...defaults } };
  const flags = { ...defaults } as Record<string, FlagValue>;
  for (const k of Object.keys(defaults)) {
    const v = rec.flags[k];
    if (v !== undefined && typeof v === typeof defaults[k]) flags[k] = v;
  }
  return { fromSave: true, ending: rec.ending, flags: flags as T };
}
