#!/usr/bin/env node
// Scaffolds a new game folder: games/NNN-<slug>/
//   pnpm new-game "the lantern hour" [--title "The Lantern Hour"] [--number 7]
// The new game is marked "draft": true in game.json, so it is never built
// into the site until its author removes that line.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const words = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))).join(' ');
if (!words) {
  console.error('Usage: pnpm new-game "<name>" [--title "Display Title"] [--number N]');
  process.exit(1);
}
const kebab = words.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const gamesDir = join(root, 'games');
mkdirSync(gamesDir, { recursive: true });
const existing = readdirSync(gamesDir).map((d) => Number(/^(\d{3})-/.exec(d)?.[1] ?? 0));
const number = opt('--number') ? Number(opt('--number')) : Math.max(0, ...existing) + 1;
const slug = `${String(number).padStart(3, '0')}-${kebab}`;
const title = opt('--title') ?? words.replace(/\b\w/g, (c) => c.toUpperCase());
const dir = join(gamesDir, slug);
if (existsSync(dir)) {
  console.error(`games/${slug} already exists`);
  process.exit(1);
}
const rootPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const shellPkg = JSON.parse(readFileSync(join(root, 'apps/shell/package.json'), 'utf8'));
const v = (name) => shellPkg.devDependencies?.[name] ?? rootPkg.devDependencies?.[name];

const files = {
  'package.json': JSON.stringify(
    {
      name: `@taledrop/game-${slug}`,
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'vite build',
        preview: 'vite preview',
        validate: 'node ../../packages/game-kit/bin/validate.mjs . && vitest run --passWithNoTests',
        test: 'vitest run --passWithNoTests',
      },
      dependencies: {
        '@taledrop/audio': 'workspace:*',
        '@taledrop/game-kit': 'workspace:*',
        '@taledrop/save': 'workspace:*',
      },
      devDependencies: {
        '@sveltejs/vite-plugin-svelte': v('@sveltejs/vite-plugin-svelte'),
        svelte: v('svelte'),
        typescript: v('typescript'),
        vite: v('vite'),
        vitest: '^5.1.2',
      },
    },
    null,
    2,
  ) + '\n',

  'game.json': JSON.stringify(
    {
      draft: true,
      slug,
      number,
      title,
      tagline: '',
      genre: '',
      primaryMechanic: '',
      secondaryMechanic: null,
      tone: '',
      uiConcept: '',
      estimatedMinutes: 90,
      endings: [],
      endingTitles: {},
      releasedAt: new Date().toISOString().slice(0, 10),
      sequelOf: null,
      readsCarryoverFrom: [],
      carryoverFlags: {},
      accent: '#000000',
    },
    null,
    2,
  ) + '\n',

  'vite.config.ts': `import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Served from <BASE_PATH>/play/${slug}/ on the site. BASE_PATH is "/<repo>" on a
// GitHub Pages project site and empty on a domain root.
const basePath = (process.env.BASE_PATH ?? '').trim().replace(/^\\/+|\\/+$/g, '');
const base = \`\${basePath ? '/' + basePath : ''}/play/${slug}/\`;

export default defineConfig({
  base,
  plugins: [svelte()],
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
`,

  'tsconfig.json': JSON.stringify(
    {
      extends: '../../tsconfig.base.json',
      compilerOptions: { types: ['vite/client'] },
      include: ['src', 'story', 'tests'],
    },
    null,
    2,
  ) + '\n',

  'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title} · Tale Drop</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./src/main.ts"></script>
  </body>
</html>
`,

  'src/main.ts': `import { mount } from 'svelte';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
`,

  'src/story.ts': `import { buildStory, type StoryData, type StoryMeta } from '@taledrop/game-kit';
import meta from '../story/meta.json';

// Story data lives in story/*.tale, separate from UI code.
const tales = import.meta.glob('../story/**/*.tale', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const story: StoryData = buildStory({
  meta: meta as StoryMeta,
  tales: Object.fromEntries(Object.entries(tales).map(([k, v]) => [k.replace('../story/', ''), v])),
});
`,

  'src/App.svelte': `<script lang="ts">
  // Starting runner: replace with this game's own interface (see DESIGN.md).
  import { newGame, visibleParagraphs, visibleChoices, choose, toSerializable, fromSerializable, libraryHref } from '@taledrop/game-kit';
  import { createSaveSlot } from '@taledrop/save';
  import { story } from './story';

  const slot = createSaveSlot<ReturnType<typeof toSerializable>>({ slug: '${slug}', version: 1 });
  const loaded = slot.load();
  let s = $state(loaded.status === 'ok' ? (fromSerializable(story, loaded.data) ?? newGame(story)) : newGame(story));
  const scene = $derived(story.scenes[s.scene]);
  const library = libraryHref(import.meta.env.BASE_URL);

  function pick(i: number) {
    const view = visibleChoices(scene, s)[i];
    if (!view?.enabled) return;
    choose(story, s, view.choice);
    s = { ...s };
    slot.save(toSerializable(s));
  }
</script>

<main>
  <a href={library}>Tale Drop library</a>
  <div aria-live="polite">
    {#each visibleParagraphs(scene, s) as p}<p>{p.text}</p>{/each}
  </div>
  {#each visibleChoices(scene, s) as c, i}
    <button disabled={!c.enabled} onclick={() => pick(i)}>{c.choice.text}</button>
  {/each}
</main>
`,

  'src/vite-env.d.ts': `/// <reference types="svelte" />
/// <reference types="vite/client" />
`,

  'story/meta.json': JSON.stringify(
    {
      title,
      start: 'opening',
      wpm: 238,
      flags: {},
      items: {},
      vars: {},
      endings: {},
      puzzles: [],
    },
    null,
    2,
  ) + '\n',

  'story/01-act-one.tale': `// Story data in the .tale format. See packages/game-kit/src/tale.ts for the syntax.
act: 1

=== opening
---
The first scene of ${title} goes here once DESIGN.md is locked.

* Begin -> opening
`,

  'tests/story.test.ts': `import { describe, expect, it } from 'vitest';
import { loadStoryFromDir } from '@taledrop/game-kit/node';
import { validateStory } from '@taledrop/game-kit';

describe('${slug} story', () => {
  it('loads', async () => {
    const { story } = await loadStoryFromDir(new URL('..', import.meta.url).pathname);
    expect(Object.keys(story.scenes).length).toBeGreaterThan(0);
    expect(validateStory(story, { minWords: 0, minScenes: 0, minEndings: 0, minShortestMinutes: 0, samples: 0 }).errors.filter((e) => e.code === 'missing-scene')).toEqual([]);
  });
});
`,

  'BRIEF.md': `# ${title}: Creative brief

Stage 1 of docs/GAME_STANDARD.md.

## The last four games
| No. | Genre | Primary mechanic | Setting | Tone | UI concept |
|---|---|---|---|---|---|

## This game
- **Genre:**
- **Setting (place, era, texture):**
- **Primary mechanic:**
- **Secondary mechanic:**
- **Tone:**
- **UI concept:**
- **Differs from the last four on:**

## Emotional promise

## Standalone or sequel

## Length target
`,

  'DESIGN.md': `# ${title}: Design lock

Stage 2 of docs/GAME_STANDARD.md. Locked before any scene prose is written.

## 1. Premise and stakes
## 2. Endings
## 3. Cast
## 4. World
## 5. Items, clues and puzzles
## 6. Mechanic rules
## 7. Act structure
## 8. Carryover flags
## 9. Length math
## 10. Data model
## Design direction
### Concept metaphor
### Typography
### Palette
### Layout paradigm
### Motion language
### Iconography and texture
## Music
`,
};

for (const [rel, content] of Object.entries(files)) {
  const p = join(dir, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}
console.log(`Created games/${slug}/ (draft). Next:
  pnpm install
  pnpm --filter @taledrop/game-${slug} dev
Write BRIEF.md and DESIGN.md first (docs/GAME_STANDARD.md), then remove "draft" from game.json to ship.`);
