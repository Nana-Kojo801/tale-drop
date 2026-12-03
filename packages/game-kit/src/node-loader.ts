import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildStory } from './tale.ts';
import type { StoryData, StoryMeta } from './types.ts';
import type { ValidateOptions } from './validate.ts';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.tale')) out.push(p);
  }
  return out;
}

/**
 * Node-side loader used by the validator and by game tests:
 * reads story/meta.json and every story/**\/*.tale, then applies
 * story/transform.ts (default export: (story) => story) if the game has one.
 */
export async function loadStoryFromDir(gameDir: string): Promise<{ story: StoryData; options: ValidateOptions }> {
  const storyDir = join(gameDir, 'story');
  const meta = JSON.parse(readFileSync(join(storyDir, 'meta.json'), 'utf8')) as StoryMeta;
  const tales: Record<string, string> = {};
  for (const f of walk(storyDir)) tales[relative(storyDir, f)] = readFileSync(f, 'utf8');
  let story = buildStory({ meta, tales });
  const transform = join(storyDir, 'transform.ts');
  if (existsSync(transform)) {
    const mod = await import(pathToFileURL(transform).href);
    story = (mod.default as (s: StoryData) => StoryData)(story);
  }
  const cfgPath = join(storyDir, 'validate.config.json');
  const options = existsSync(cfgPath) ? (JSON.parse(readFileSync(cfgPath, 'utf8')) as ValidateOptions) : {};
  return { story, options };
}
