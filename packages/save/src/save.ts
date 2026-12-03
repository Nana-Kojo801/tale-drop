import { defaultStore, safeParse, safeWrite, type KeyValueStore } from './storage.ts';

export const KEY_PREFIX = 'taledrop:';

export function saveKey(slug: string): string {
  return `${KEY_PREFIX}${slug}:save`;
}

/** What is stored on disk. `data` is the game's own state. */
export interface SaveEnvelope<T> {
  version: number;
  savedAt: string;
  data: T;
}

/**
 * Migrations upgrade data one version at a time:
 * `migrations[1]` turns a version-1 payload into a version-2 payload.
 * A migration may throw or return undefined to signal "cannot migrate";
 * the save is then reported as `reset` instead of crashing the game.
 */
export type Migrations = Record<number, (data: any) => unknown>;

export interface SaveSlotOptions<T> {
  slug: string;
  version: number;
  migrations?: Migrations;
  /** Optional shape check run after migration. Return false to reject the data. */
  validate?: (data: unknown) => data is T;
  store?: KeyValueStore;
  now?: () => Date;
}

export type LoadResult<T> =
  | { status: 'empty' }
  | { status: 'ok'; data: T; savedAt: string; migratedFrom?: number }
  | { status: 'reset'; reason: string };

export interface SaveSlot<T> {
  readonly key: string;
  load(): LoadResult<T>;
  save(data: T): boolean;
  clear(): void;
  exists(): boolean;
  /** Last-saved timestamp without loading the whole payload into the game. */
  peek(): { version: number; savedAt: string } | null;
}

function isEnvelope(v: unknown): v is SaveEnvelope<unknown> {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as SaveEnvelope<unknown>).version === 'number' &&
    Number.isInteger((v as SaveEnvelope<unknown>).version) &&
    'data' in v
  );
}

export function createSaveSlot<T>(opts: SaveSlotOptions<T>): SaveSlot<T> {
  const key = saveKey(opts.slug);
  const store = () => opts.store ?? defaultStore();
  const now = opts.now ?? (() => new Date());
  if (!Number.isInteger(opts.version) || opts.version < 1) {
    throw new Error(`Save version must be a positive integer, got ${opts.version}`);
  }

  function load(): LoadResult<T> {
    let raw: string | null;
    try {
      raw = store().getItem(key);
    } catch {
      return { status: 'empty' };
    }
    if (raw == null) return { status: 'empty' };
    const parsed = safeParse(raw);
    if (!isEnvelope(parsed)) return { status: 'reset', reason: 'Save data was unreadable.' };
    if (parsed.version > opts.version) {
      return { status: 'reset', reason: `Save is from a newer version (${parsed.version}).` };
    }
    let data: unknown = parsed.data;
    let v = parsed.version;
    const startVersion = v;
    while (v < opts.version) {
      const step = opts.migrations?.[v];
      if (!step) return { status: 'reset', reason: `No migration from save version ${v}.` };
      try {
        data = step(data);
      } catch {
        return { status: 'reset', reason: `Migration from version ${v} failed.` };
      }
      if (data === undefined) return { status: 'reset', reason: `Save version ${v} cannot be migrated.` };
      v += 1;
    }
    if (opts.validate && !opts.validate(data)) {
      return { status: 'reset', reason: 'Save data did not match the expected shape.' };
    }
    const savedAt = typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date(0).toISOString();
    if (startVersion !== opts.version) {
      // Persist the upgraded save so migration runs once.
      safeWrite(store(), key, { version: opts.version, savedAt, data });
      return { status: 'ok', data: data as T, savedAt, migratedFrom: startVersion };
    }
    return { status: 'ok', data: data as T, savedAt };
  }

  function save(data: T): boolean {
    const env: SaveEnvelope<T> = { version: opts.version, savedAt: now().toISOString(), data };
    return safeWrite(store(), key, env);
  }

  function clear(): void {
    try {
      store().removeItem(key);
    } catch {
      /* nothing to clear */
    }
  }

  function peek() {
    const parsed = safeParse((() => {
      try {
        return store().getItem(key);
      } catch {
        return null;
      }
    })());
    if (!isEnvelope(parsed)) return null;
    return { version: parsed.version, savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '' };
  }

  return { key, load, save, clear, exists: () => peek() !== null, peek };
}
