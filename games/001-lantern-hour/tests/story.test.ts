import { describe, expect, it } from 'vitest';
import { loadStoryFromDir } from '@taledrop/game-kit/node';
import { validateStory } from '@taledrop/game-kit';

describe('001-lantern-hour story', () => {
  it('loads', async () => {
    const { story } = await loadStoryFromDir(new URL('..', import.meta.url).pathname);
    expect(Object.keys(story.scenes).length).toBeGreaterThan(0);
    expect(validateStory(story, { minWords: 0, minScenes: 0, minEndings: 0, minShortestMinutes: 0, samples: 0 }).errors.filter((e) => e.code === 'missing-scene')).toEqual([]);
  });
});
