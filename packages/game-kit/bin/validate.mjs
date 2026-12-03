#!/usr/bin/env node
// Usage: taledrop-validate [gameDir] [--json] [--design]
//   --design  structure only: skip the length thresholds (for the design-lock stage, before prose)
// Validates a game's story data against the Tale Drop Game Standard.
import { resolve, basename } from 'node:path';
import { loadStoryFromDir } from '../src/node-loader.ts';
import { validateStory, formatReport } from '../src/validate.ts';

const args = process.argv.slice(2);
const json = args.includes('--json');
const design = args.includes('--design');
const dir = resolve(args.find((a) => !a.startsWith('--')) ?? '.');

try {
  const { story, options } = await loadStoryFromDir(dir);
  const report = validateStory(
    story,
    design ? { ...options, minWords: 0, minShortestMinutes: 0, minScenes: options.minScenes ?? 50 } : options,
  );
  if (json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatReport(report, `${story.meta.title} (${basename(dir)})`));
  process.exit(report.ok ? 0 : 1);
} catch (e) {
  console.error(`Could not validate ${dir}:\n  ${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
