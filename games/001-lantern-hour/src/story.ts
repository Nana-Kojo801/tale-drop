import { buildStory, type StoryData, type StoryMeta } from '@taledrop/game-kit';
import meta from '../story/meta.json';
import transform from '../story/transform.ts';
import code from '../story/code.json';

// Story data lives in story/*.tale, separate from UI code.
const tales = import.meta.glob('../story/**/*.tale', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const story: StoryData = transform(
  buildStory({
    meta: meta as StoryMeta,
    tales: Object.fromEntries(Object.entries(tales).map(([k, v]) => [k.replace('../story/', ''), v])),
  }),
);

export { signals, ranges, printed, type SignalDef } from '../story/transform.ts';
export { code };
export type RangeId = 'long' | 'medium' | 'ship';
