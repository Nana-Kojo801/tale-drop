import { getCarryover, saveKey, defaultStore, type CarryoverRecord } from '@taledrop/save';

export interface Progress {
  started: boolean;
  finished: CarryoverRecord | null;
}

/** Browser-only: what this visitor has done with a game. */
export function readProgress(slug: string): Progress {
  const store = defaultStore();
  let started = false;
  try {
    started = store.getItem(saveKey(slug)) !== null;
  } catch {
    started = false;
  }
  return { started, finished: getCarryover(slug, store) };
}
