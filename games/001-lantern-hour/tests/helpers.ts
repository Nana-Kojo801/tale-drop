import { loadStoryFromDir } from '@taledrop/game-kit/node';

let cached: ReturnType<typeof loadStoryFromDir> | null = null;
export function story() {
  cached ??= loadStoryFromDir(new URL('..', import.meta.url).pathname);
  return cached;
}
