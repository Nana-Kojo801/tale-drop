// End-to-end playthroughs of the built game in a real browser.
//
//   node e2e/playthrough.ts http://localhost:4173/tale-drop/play/001-lantern-hour/ [--shots dir] [--only lantern]
//
// For each route a planner searches the story (the same data the game runs on)
// for a sequence of choices that reaches the route's goal. The browser then
// plays that sequence through the real interface: piano keys for choices, the
// receiver dial driven from the keyboard until the magic eye locks, the decode
// desk, the padlock wheels, and the boarding played turn by turn. After every
// step it checks the autosave to confirm the game is in the scene the plan
// expects. Routes cover all four endings, a reload mid-game, a checkpoint
// retry after the door goes, and an old save from an earlier version.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  evalCond,
  newGame,
  choose,
  takeBranch,
  visibleChoices,
  cloneState,
  walkCond,
  type LiveState,
  type StoryData,
  type Cond,
} from '@taledrop/game-kit';
import { loadStoryFromDir } from '@taledrop/game-kit/node';
import { availableCrew, suggest, type Assignment, type CrewId, type Prep, type SiegeState } from '../src/siege/rules.ts';
import signalsJson from '../story/signals.json' with { type: 'json' };
import codeJson from '../story/code.json' with { type: 'json' };

const SLUG = '001-lantern-hour';
const SAVE_KEY = `taledrop:${SLUG}:save`;
const SETTINGS_KEY = `taledrop:${SLUG}:settings`;

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const globalRoot = execSync('npm root -g').toString().trim();
    return createRequire(globalRoot + '/')('playwright');
  }
}

// ---------------------------------------------------------------- planner

type Step = { kind: 'choice'; text: string; to: string } | { kind: 'branch'; id: string; to: string };

interface Route {
  name: string;
  ending: string;
  /** Goal for the planner: reached when this holds on entering a scene. */
  goal: (s: LiveState) => boolean;
  /** Scenes whose visit the goal depends on (kept in the search key). */
  seenKeys?: string[];
  /** Flags or items the goal depends on (kept in the search key). */
  keep?: string[];
  /** How to play the boarding, if the route reaches it. */
  siege?: 'expert' | 'rest';
  /** After the boarding (or the goal), the choice texts to press, in order. */
  after: string[];
  /** Extra checks during the route. */
  reloadAt?: string;
  retryBreach?: boolean;
  width: number;
}

const has = (s: LiveState, f: string) => s.flags.has(f);

function plan(story: StoryData, route: Route): Step[] {
  // Search on the parts of the state that can change what is offered: flags,
  // items, vars and visits read by some choice or branch condition, plus
  // whatever the route's goal names. Everything else is carried along but
  // doesn't split the search.
  const seenKeys = new Set<string>(route.seenKeys ?? []);
  const flagKeys = new Set<string>(route.keep ?? []);
  const itemKeys = new Set<string>(route.keep ?? []);
  const varKeys = new Set<string>();
  const note = (c?: Cond) =>
    walkCond(c, (l) => {
      if (l.t === 'seen') seenKeys.add(l.scene);
      if (l.t === 'flag') flagKeys.add(l.name);
      if (l.t === 'item') itemKeys.add(l.name);
      if (l.t === 'var') varKeys.add(l.name);
    });
  for (const sc of Object.values(story.scenes)) {
    for (const c of sc.choices) {
      note(c.if);
      note(c.show);
    }
    for (const b of sc.branches) note(b.if);
  }
  const key = (s: LiveState) =>
    [
      s.scene,
      [...flagKeys].filter((f) => s.flags.has(f)).join(','),
      [...itemKeys].filter((f) => s.items.has(f)).join(','),
      [...varKeys].map((v) => s.vars[v] ?? 0).join(','),
      [...seenKeys].filter((x) => s.seen.has(x)).join(','),
    ].join('|');
  const pack = (s: LiveState) => JSON.stringify([s.scene, [...s.flags], [...s.items], s.vars, [...s.seen]]);
  const unpack = (j: string): LiveState => {
    const [scene, flags, items, vars, seen] = JSON.parse(j);
    return { scene, flags: new Set(flags), items: new Set(items), vars, seen: new Set(seen), firstVisit: false };
  };

  const start = newGame(story);
  const prev = new Map<string, { from: string | null; step: Step | null; state: string }>();
  prev.set(key(start), { from: null, step: null, state: pack(start) });
  let frontier = [key(start)];
  while (frontier.length) {
    const next: string[] = [];
    for (const k of frontier) {
      const state = unpack(prev.get(k)!.state);
      const scene = story.scenes[state.scene];
      if (scene.ending) continue;
      if (scene.mechanic === 'siege') continue; // the boarding is played, not planned
      const moves: [Step, LiveState][] = [];
      for (const v of visibleChoices(scene, state)) {
        if (!v.enabled) continue;
        const s2 = cloneState(state);
        choose(story, s2, v.choice);
        moves.push([{ kind: 'choice', text: v.choice.text, to: s2.scene }, s2]);
      }
      for (const b of scene.branches) {
        if (!evalCond(b.if, state)) continue;
        const s2 = cloneState(state);
        if (!takeBranch(story, s2, b.id)) continue;
        moves.push([{ kind: 'branch', id: b.id, to: s2.scene }, s2]);
      }
      for (const [step, s2] of moves) {
        const k2 = key(s2);
        if (prev.has(k2)) continue;
        prev.set(k2, { from: k, step, state: pack(s2) });
        if (route.goal(s2)) {
          const steps: Step[] = [];
          for (let x: string | null = k2; x; x = prev.get(x)!.from) {
            const e = prev.get(x)!;
            if (e.step) steps.push(e.step);
          }
          return steps.reverse();
        }
        next.push(k2);
      }
    }
    frontier = next;
  }
  throw new Error(`No plan reaches the goal for route ${route.name}`);
}

// ---------------------------------------------------------------- routes

const ROUTES: Route[] = [
  {
    name: 'lantern',
    ending: 'ending_lantern',
    width: 1280,
    seenKeys: ['a4_answer'],
    keep: ['gordon_ally', 'cosmo_aboard', 'queue_ready', 'alfie_turned', 'lenny_ally'],
    goal: (s) =>
      s.scene === 'a4_siege' &&
      has(s, 'gordon_ally') &&
      has(s, 'cosmo_aboard') &&
      has(s, 'queue_ready') &&
      has(s, 'alfie_turned') &&
      has(s, 'lenny_ally') &&
      s.seen.has('a4_answer'),
    siege: 'expert',
    after: ['Watch the boats come in'],
    reloadAt: 'a2_hub',
  },
  {
    name: 'held',
    ending: 'ending_held',
    width: 390,
    keep: ['transmitter_live', 'timber', 'hose_rigged', 'fixed_generator_well', 'gordon_against'],
    goal: (s) =>
      s.scene === 'a4_siege' &&
      !has(s, 'transmitter_live') &&
      s.items.has('timber') &&
      has(s, 'hose_rigged') &&
      has(s, 'fixed_generator_well') &&
      has(s, 'gordon_against'),
    siege: 'expert',
    after: ['Watch them go'],
  },
  {
    name: 'dead-air',
    ending: 'ending_dead_air',
    width: 1280,
    keep: ['broke_word'],
    goal: (s) => s.scene === 'a4_siege' && has(s, 'broke_word'),
    siege: 'rest',
    retryBreach: true,
    after: ['Let it go'],
  },
  {
    name: 'handover',
    ending: 'ending_handover',
    width: 390,
    goal: (s) => s.scene === 'e_handover',
    after: [],
  },
];

// ---------------------------------------------------------------- browser

const url = process.argv[2] ?? 'http://localhost:4173/tale-drop/play/001-lantern-hour/';
const shotsDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const { story } = await loadStoryFromDir(new URL('..', import.meta.url).pathname);
const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const failures: string[] = [];
const sigs = signalsJson.signals as Record<string, { range: 'long' | 'medium' | 'ship'; freq: number }>;
const RANGES = ['long', 'medium', 'ship'] as const;

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof browser.newContext>>['newPage']>>;

async function save(page: Page) {
  return page.evaluate((k: string) => {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  }, SAVE_KEY);
}
async function sceneNow(page: Page): Promise<string | null> {
  return (await save(page))?.data?.state?.scene ?? null;
}
async function waitScene(page: Page, id: string, what: string) {
  const until = Date.now() + 8000;
  let now: string | null = null;
  while (Date.now() < until) {
    now = await sceneNow(page);
    if (now === id) return;
    await page.waitForTimeout(60);
  }
  throw new Error(`${what}: expected scene ${id}, game is in ${now}`);
}

async function shot(page: Page, route: Route, name: string) {
  if (!shotsDir) return;
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(shotsDir, `${route.width}-${route.name}-${name}.png`) });
}

async function tune(page: Page, id: string) {
  const sig = sigs[id];
  const dial = page.locator('[role="slider"]');
  await dial.waitFor();
  // Range: read it from the dial's label, step with [ and ].
  for (let i = 0; i < 4; i++) {
    const label = (await dial.getAttribute('aria-label')) ?? '';
    const cur = RANGES.findIndex((r) => label.includes(r));
    const want = RANGES.indexOf(sig.range);
    if (cur === want) break;
    await page.keyboard.press(cur < want ? ']' : '[');
    await page.waitForTimeout(50);
  }
  const step = signalsJson.ranges[sig.range].step;
  const coarse = signalsJson.ranges[sig.range].coarse;
  for (let i = 0; i < 400; i++) {
    const f = Number(await dial.getAttribute('aria-valuenow'));
    const d = sig.freq - f;
    if (d === 0) break;
    if (Math.abs(d) >= coarse) await page.keyboard.press(d > 0 ? 'Shift+ArrowRight' : 'Shift+ArrowLeft');
    else await page.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(d) < step) throw new Error(`Signal ${id} at ${sig.freq} is off the ${step} kc/s grid`);
  }
  // Hold still until the eye closes and the game moves on.
}

async function decode(page: Page) {
  const selects = page.locator('.desk select');
  const n = await selects.count();
  for (let i = 0; i < n; i++) await selects.nth(i).selectOption(codeJson.solution[i]);
  await page.getByRole('button', { name: 'Read it through' }).click();
}

async function combo(page: Page, code: string) {
  for (let i = 0; i < code.length; i++) {
    for (let k = 0; k < 10; k++) {
      const label = (await page.getByLabel(`Wheel ${i + 1}:`, { exact: false }).getAttribute('aria-label')) ?? '';
      if (label.endsWith(`: ${code[i]}`)) break;
      await page.getByRole('button', { name: `Wheel ${i + 1} up` }).click();
    }
  }
  await page.getByRole('button', { name: 'Pull the shackle' }).click();
}

function prepOf(state: { flags: string[]; items: string[] }): Prep {
  const flags = new Set(state.flags);
  return {
    crew: availableCrew(flags),
    alfieTurned: flags.has('alfie_turned'),
    timber: state.items.includes('timber'),
    hose: flags.has('hose_rigged'),
    bled: flags.has('fixed_generator_well'),
    transmitterLive: flags.has('transmitter_live'),
    queued: flags.has('queue_ready'),
  };
}

const NAMES: Record<CrewId, string> = { win: 'Win', dorrie: 'Dorrie', lenny: 'Lenny', gordon: 'Gordon', cosmo: 'Cosmo' };
const TITLES: Record<string, string> = { west: 'West door', north: 'North door', hatch: 'Roof hatch', generator: 'Generator', mic: 'Microphone' };

async function playSiege(page: Page, route: Route, mode: 'expert' | 'rest'): Promise<string> {
  await page.getByRole('region', { name: 'The boarding' }).waitFor();
  let turns = 0;
  for (;;) {
    const sv = (await save(page)).data;
    const s = sv.siege as SiegeState | null;
    if (s?.outcome) break;
    const prep = prepOf(sv.state);
    const a: Assignment = mode === 'expert' && s ? suggest(s, prep) : {};
    for (const id of prep.crew) {
      const row = page.locator('fieldset.row').filter({ has: page.locator('.token', { hasText: new RegExp(`^${NAMES[id]}$`) }) });
      const post = a[id];
      if (post) await row.locator(`button[title="${TITLES[post]}"]`).click();
      else await row.locator('button.rest').click();
    }
    if (turns === 1) await shot(page, route, 'siege');
    await page.getByRole('button', { name: 'Hold for half an hour' }).click();
    turns++;
    await page.waitForTimeout(80);
    if (turns > 12) throw new Error('The boarding did not finish');
  }
  const outcome = (await save(page)).data.siege.outcome as string;
  await shot(page, route, `siege-${outcome}`);
  await page.getByRole('button', { name: 'Go on' }).click();
  return outcome;
}

async function press(page: Page, text: string) {
  const btn = page.getByRole('button', { name: text, exact: true });
  await btn.waitFor({ timeout: 8000 });
  await btn.click();
}

async function runRoute(route: Route) {
  const t0 = Date.now();
  const steps = plan(story, route);
  console.log(`\n[${route.name}] planned ${steps.length} steps to ${route.goal.name || 'goal'}`);
  const ctx = await browser.newContext({ viewport: { width: route.width, height: route.width < 600 ? 844 : 860 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e: Error) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
  page.on('requestfailed', (r: { url(): string }) => errors.push(`requestfailed: ${r.url()}`));

  await page.goto(url);
  await page.evaluate(([k]: string[]) => localStorage.setItem(k, JSON.stringify({ textSize: 1, speed: 3, endings: '' })), [SETTINGS_KEY]);
  await page.reload();
  await shot(page, route, 'title');
  await press(page, 'Begin');
  await waitScene(page, story.meta.start, 'start');
  await shot(page, route, 'act1');

  const shotAt = new Set(['a1_watch', 'a2_hub', 'a2_decode', 'a3_prep', 'a3_magazine', 'a3_alfie', 'a4_tug', 'a3_bunk_night']);
  let reloaded = false;
  for (const [i, step] of steps.entries()) {
    const here = await sceneNow(page);
    if (here && shotAt.has(here)) {
      await shot(page, route, here);
      shotAt.delete(here);
    }
    if (route.reloadAt && !reloaded && here === route.reloadAt) {
      reloaded = true;
      await page.reload();
      await press(page, 'Continue the watch');
      await waitScene(page, here, 'after reload');
      console.log(`  reload at ${here}: resumed in the same scene`);
    }
    try {
      if (step.kind === 'choice') await press(page, step.text);
      else if (step.id.startsWith('sig:')) await tune(page, step.id.slice(4));
      else if (step.id === 'solved') await decode(page);
      else if (step.id === 'open') await combo(page, story.scenes[here!].data?.code ?? '000');
      else throw new Error(`No way to drive branch ${step.id}`);
    } catch (e) {
      await shot(page, route, `fail-step-${i + 1}`);
      const detail = await page.locator("details").first().textContent({ timeout: 500 }).catch(() => "");
      if (detail) console.log("  error screen:", detail);
      throw new Error(`step ${i + 1} in ${here} (${step.kind === 'choice' ? step.text : step.id}): ${(e as Error).message.split('\n')[0]}`);
    }
    await waitScene(page, step.to, `step ${i + 1} (${step.kind === 'choice' ? step.text : step.id})`);
  }

  if (route.siege) {
    let outcome = await playSiege(page, route, route.siege);
    if (route.retryBreach) {
      if (outcome !== 'fell') throw new Error(`Expected the door to go, got ${outcome}`);
      await press(page, 'Try the night again from half past one');
      await waitScene(page, 'a4_siege', 'retry');
      console.log('  retry from the breach: back at half past one');
      outcome = await playSiege(page, route, route.siege);
    }
    console.log(`  boarding: ${outcome}`);
  }
  for (const t of route.after) await press(page, t);

  // Ending screen and carryover.
  await page.locator('.ending, [data-ending]').first().waitFor({ timeout: 8000 }).catch(() => {});
  const sv = await save(page);
  const scene = story.scenes[sv.data.state.scene];
  if (scene.ending !== route.ending) throw new Error(`Ended in ${scene.ending ?? sv.data.state.scene}, wanted ${route.ending}`);
  const carry = await page.evaluate(() => JSON.parse(localStorage.getItem('taledrop:carryover') ?? 'null'));
  const rec = carry?.games?.[SLUG];
  if (!rec || rec.ending !== route.ending) throw new Error(`Carryover not written for ${route.ending}: ${JSON.stringify(rec)}`);
  await shot(page, route, 'ending');
  // An ending survives a refresh too.
  await page.reload();
  await page.getByRole('button', { name: /Continue the watch|Start a new log|Credits/ }).first().waitFor();
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`  reached ${route.ending} in ${((Date.now() - t0) / 1000).toFixed(1)}s; carryover flags ${Object.entries(rec.flags).filter(([, v]) => v).map(([k]) => k).join(', ') || '(none)'}`);
  await ctx.close();
}

async function oldSave() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e: Error) => errors.push(e.message));
  await page.goto(url);
  for (const [label, value] of [
    ['version 0 save', JSON.stringify({ version: 0, savedAt: '2026-01-01T00:00:00Z', data: { scene: 'nowhere' } })],
    ['corrupt JSON', '{"version":1,"data":'],
    ['unknown scene', JSON.stringify({ version: 1, savedAt: '2026-01-01T00:00:00Z', data: { state: { scene: 'a9_gone', flags: [], items: [], vars: {}, seen: [] } } })],
  ]) {
    await page.evaluate(([k, v]: string[]) => localStorage.setItem(k, v), [SAVE_KEY, value]);
    await page.reload();
    await page.getByRole('button', { name: /Begin|Continue the watch|Start a new log/ }).first().waitFor({ timeout: 8000 });
    console.log(`  ${label}: title screen loads`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await ctx.close();
}

for (const r of ROUTES) {
  if (only && r.name !== only) continue;
  try {
    await runRoute(r);
  } catch (e) {
    failures.push(`${r.name}: ${(e as Error).message}`);
    console.log(`  FAILED: ${(e as Error).message}`);
  }
}
if (!only) {
  console.log('\n[old saves]');
  try {
    await oldSave();
  } catch (e) {
    failures.push(`old saves: ${(e as Error).message}`);
  }
}
await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} failure(s):\n${failures.join('\n')}`);
  process.exit(1);
}
console.log('\nAll playthroughs passed.');
