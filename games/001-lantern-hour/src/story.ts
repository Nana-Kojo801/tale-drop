import { buildStory, type StoryData, type StoryMeta } from '@taledrop/game-kit';
import meta from '../story/meta.json';

// Story data lives in story/*.tale, separate from UI code.
const tales = import.meta.glob('../story/**/*.tale', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const story: StoryData = buildStory({
  meta: meta as StoryMeta,
  tales: Object.fromEntries(Object.entries(tales).map(([k, v]) => [k.replace('../story/', ''), v])),
});
