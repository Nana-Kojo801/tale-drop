import { defaultStore, safeParse, safeWrite, type KeyValueStore } from './storage.ts';

/**
 * Small typed settings bag stored under `taledrop:<scope>:settings`.
 * Unknown or mistyped fields fall back to defaults, so adding a setting
 * later never breaks older stored values.
 */
type Widen<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] extends number ? number : T[K] extends string ? string : T[K] };

export function createSettings<D extends Record<string, string | number | boolean>>(
  scope: string,
  defaults: D,
  store?: KeyValueStore,
) {
  type T = Widen<D>;
  const key = `taledrop:${scope}:settings`;
  const s = () => store ?? defaultStore();

  function load(): T {
    let raw: string | null = null;
    try {
      raw = s().getItem(key);
    } catch {
      /* use defaults */
    }
    const parsed = safeParse(raw);
    const out = { ...defaults } as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      for (const k of Object.keys(defaults)) {
        const v = (parsed as Record<string, unknown>)[k];
        if (typeof v === typeof (defaults as Record<string, unknown>)[k]) out[k] = v;
      }
    }
    return out as T;
  }

  function save(values: T): boolean {
    return safeWrite(s(), key, values);
  }

  function update(patch: Partial<T>): T {
    const next = { ...load(), ...patch } as T;
    save(next);
    return next;
  }

  return { key, load, save, update };
}
