import { condToString, walkCond } from './expr.ts';
import { applyEffects, cloneState, enterScene, evalCond, newGame, visibleParagraphs, type LiveState } from './runtime.ts';
import { countWords } from './tale.ts';
import { createRng } from './rng.ts';
import type { Cond, Effect, Scene, StoryData } from './types.ts';

export interface ValidateOptions {
  /** Abort exploration beyond this many distinct states. */
  maxStates?: number;
  /** Words per minute for reading-time estimates. */
  wpm?: number;
  minShortestMinutes?: number;
  minWords?: number;
  minScenes?: number;
  minEndings?: number;
  /** Random playthroughs used to estimate how much one run sees. */
  samples?: number;
  seed?: number;
}

export interface Issue {
  code: string;
  message: string;
  where?: string;
  path?: string[];
}

export interface EndingReport {
  id: string;
  title: string;
  reachable: boolean;
  shortestWords: number;
  shortestMinutes: number;
  shortestPath: string[];
}

export interface ValidationReport {
  ok: boolean;
  errors: Issue[];
  warnings: Issue[];
  endings: EndingReport[];
  stats: {
    scenes: number;
    words: number;
    wordsByAct: Record<string, number>;
    states: number;
    shortestMinutes: number;
    shortestEnding: string | null;
    wpm: number;
    sampledRuns: number;
    avgRunWords: number;
    maxRunCoverage: number;
    avgRunCoverage: number;
  };
}

const DEFAULTS: Required<ValidateOptions> = {
  maxStates: 2_000_000,
  wpm: 238,
  minShortestMinutes: 25,
  minWords: 15000,
  minScenes: 50,
  minEndings: 3,
  samples: 400,
  seed: 1,
};

interface Edge {
  to: number;
  weight: number;
  label: string;
}

export function sceneWords(scene: Scene): number {
  let n = 0;
  for (const p of scene.paras) n += countWords(p.text);
  for (const c of scene.choices) n += countWords(c.text);
  return n;
}

export function validateStory(story: StoryData, options: ValidateOptions = {}): ValidationReport {
  const o = { ...DEFAULTS, ...options, wpm: options.wpm ?? story.meta.wpm ?? DEFAULTS.wpm };
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const { meta, scenes } = story;
  const sceneIds = Object.keys(scenes);

  // ---------- structural checks ----------
  const flagsSet = new Set<string>();
  const flagsRead = new Set<string>();
  const itemsAdded = new Set<string>();
  const itemsRead = new Set<string>();
  const varsRead = new Set<string>();
  const seenRead = new Set<string>();

  const checkEffects = (effects: Effect[], where: string) => {
    for (const e of effects) {
      if (e.op === 'set' || e.op === 'clear') {
        if (!(e.flag in meta.flags)) errors.push({ code: 'undeclared-flag', message: `Flag "${e.flag}" is not declared in meta.flags`, where });
        if (e.op === 'set') flagsSet.add(e.flag);
      } else if (e.op === 'add' || e.op === 'drop') {
        if (!(e.item in meta.items)) errors.push({ code: 'undeclared-item', message: `Item "${e.item}" is not declared in meta.items`, where });
        if (e.op === 'add') itemsAdded.add(e.item);
      } else if (!(e.name in meta.vars)) {
        errors.push({ code: 'undeclared-var', message: `Variable "${e.name}" is not declared in meta.vars`, where });
      }
    }
  };
  const checkCond = (c: Cond | undefined, where: string, affectsFlow: boolean) => {
    walkCond(c, (leaf) => {
      if (leaf.t === 'flag') {
        if (!(leaf.name in meta.flags)) errors.push({ code: 'undeclared-flag', message: `Flag "${leaf.name}" is not declared`, where });
        if (affectsFlow) flagsRead.add(leaf.name);
      } else if (leaf.t === 'item') {
        if (!(leaf.name in meta.items)) errors.push({ code: 'undeclared-item', message: `Item "${leaf.name}" is not declared`, where });
        if (affectsFlow) itemsRead.add(leaf.name);
      } else if (leaf.t === 'var') {
        if (!(leaf.name in meta.vars)) errors.push({ code: 'undeclared-var', message: `Variable "${leaf.name}" is not declared`, where });
        if (affectsFlow) varsRead.add(leaf.name);
      } else if (leaf.t === 'seen') {
        if (!scenes[leaf.scene]) errors.push({ code: 'missing-scene', message: `seen:${leaf.scene} names a scene that does not exist`, where });
        if (affectsFlow) seenRead.add(leaf.scene);
      }
    });
  };
  const allFlagsMentioned = new Set<string>();
  const allItemsMentioned = new Set<string>();
  const mention = (c: Cond | undefined) =>
    walkCond(c, (l) => {
      if (l.t === 'flag') allFlagsMentioned.add(l.name);
      if (l.t === 'item') allItemsMentioned.add(l.name);
    });

  if (!scenes[meta.start]) errors.push({ code: 'missing-start', message: `Start scene "${meta.start}" does not exist` });

  const endingScenes = new Map<string, string[]>();
  for (const s of Object.values(scenes)) {
    const where = s.source ?? s.id;
    checkEffects(s.enter, where);
    for (const p of s.paras) {
      checkCond(p.if, where, false);
      mention(p.if);
    }
    if (s.paras.length === 0) errors.push({ code: 'empty-scene', message: `Scene "${s.id}" has no text`, where });
    for (const c of s.choices) {
      if (!scenes[c.to]) errors.push({ code: 'missing-scene', message: `Choice "${c.text}" goes to missing scene "${c.to}"`, where });
      checkCond(c.if, where, true);
      checkCond(c.show, where, false);
      mention(c.if);
      mention(c.show);
      checkEffects(c.do, where);
    }
    for (const b of s.branches) {
      if (b.to && !scenes[b.to]) errors.push({ code: 'missing-scene', message: `Branch "${b.id}" goes to missing scene "${b.to}"`, where });
      checkCond(b.if, where, true);
      mention(b.if);
      checkEffects(b.do, where);
    }
    if (s.ending) {
      if (!meta.endings[s.ending]) errors.push({ code: 'undeclared-ending', message: `Scene "${s.id}" ends with undeclared ending "${s.ending}"`, where });
      if (s.choices.length || s.branches.length)
        errors.push({ code: 'ending-with-exits', message: `Ending scene "${s.id}" also has choices`, where });
      endingScenes.set(s.ending, [...(endingScenes.get(s.ending) ?? []), s.id]);
    } else if (s.choices.length === 0 && s.branches.length === 0) {
      errors.push({ code: 'dead-end', message: `Scene "${s.id}" has no choices and is not an ending`, where });
    }
    if (!Number.isFinite(s.act)) errors.push({ code: 'bad-act', message: `Scene "${s.id}" has no valid act`, where });
  }
  for (const id of Object.keys(meta.endings)) {
    if (!endingScenes.has(id)) errors.push({ code: 'ending-without-scene', message: `Ending "${id}" has no scene` });
  }
  for (const [id, v] of Object.entries(meta.vars)) {
    if (v.min > v.max || v.initial < v.min || v.initial > v.max)
      errors.push({ code: 'bad-var', message: `Variable "${id}" has inconsistent min/max/initial` });
  }
  for (const f of flagsRead) {
    if (!flagsSet.has(f)) errors.push({ code: 'flag-never-set', message: `Flag "${f}" is tested but never set, so that test can never pass` });
  }
  for (const i of itemsRead) {
    if (!itemsAdded.has(i)) errors.push({ code: 'item-never-given', message: `Item "${i}" is required but never given` });
  }
  for (const f of Object.keys(meta.flags)) {
    if (!flagsSet.has(f) && !allFlagsMentioned.has(f)) warnings.push({ code: 'unused-flag', message: `Flag "${f}" is declared but never used` });
  }
  for (const i of Object.keys(meta.items)) {
    if (!itemsAdded.has(i)) warnings.push({ code: 'unused-item', message: `Item "${i}" is declared but never given` });
  }

  const puzzles = meta.puzzles ?? [];
  for (const p of puzzles) {
    if (!(p.solution in meta.flags)) errors.push({ code: 'puzzle-bad-solution', message: `Puzzle "${p.id}" solution flag "${p.solution}" is not declared` });
    if (p.clues.length < 2) errors.push({ code: 'puzzle-few-clues', message: `Puzzle "${p.id}" needs at least two clues, has ${p.clues.length}` });
    for (const c of p.clues) {
      if (c.startsWith('flag:')) {
        if (!(c.slice(5) in meta.flags)) errors.push({ code: 'puzzle-bad-clue', message: `Puzzle "${p.id}" clue "${c}" is not a declared flag` });
      } else if (!scenes[c]) errors.push({ code: 'puzzle-bad-clue', message: `Puzzle "${p.id}" clue scene "${c}" does not exist` });
    }
    flagsRead.add(p.solution);
    for (const c of p.clues) if (c.startsWith('flag:')) flagsRead.add(c.slice(5));
  }

  const emptyReport = (): ValidationReport => ({
    ok: false,
    errors,
    warnings,
    endings: [],
    stats: {
      scenes: sceneIds.length,
      words: totalWords(),
      wordsByAct: wordsByAct(),
      states: 0,
      shortestMinutes: 0,
      shortestEnding: null,
      wpm: o.wpm,
      sampledRuns: 0,
      avgRunWords: 0,
      maxRunCoverage: 0,
      avgRunCoverage: 0,
    },
  });
  function totalWords() {
    return Object.values(scenes).reduce((n, s) => n + sceneWords(s), 0);
  }
  function wordsByAct() {
    const out: Record<string, number> = {};
    for (const s of Object.values(scenes)) out[s.act] = (out[s.act] ?? 0) + sceneWords(s);
    return out;
  }
  if (errors.length) return emptyReport();

  // ---------- state-space exploration ----------
  // Only names that can change which exits are open are part of a state's identity.
  const flagKeys = [...flagsRead].sort();
  const itemKeys = [...itemsRead].sort();
  const varKeys = [...varsRead].sort();
  const seenKeys = [...seenRead].sort();
  const keyOf = (s: LiveState) => {
    let k = s.scene + '|';
    for (const f of flagKeys) k += s.flags.has(f) ? '1' : '0';
    k += '|';
    for (const i of itemKeys) k += s.items.has(i) ? '1' : '0';
    k += '|';
    for (const v of varKeys) k += (s.vars[v] ?? 0) + ',';
    k += '|';
    for (const x of seenKeys) k += s.seen.has(x) ? '1' : '0';
    return k;
  };
  const paraWords = (s: LiveState) => {
    const sc = scenes[s.scene];
    let n = 0;
    for (const p of visibleParagraphs(sc, s)) n += countWords(p.text);
    return n;
  };

  const states: LiveState[] = [];
  const index = new Map<string, number>();
  const parent: number[] = [];
  const parentLabel: string[] = [];
  const edges: Edge[][] = [];
  const add = (s: LiveState, from: number, label: string): number => {
    const k = keyOf(s);
    let i = index.get(k);
    if (i === undefined) {
      i = states.length;
      index.set(k, i);
      states.push(s);
      parent.push(from);
      parentLabel.push(label);
      edges.push([]);
    }
    return i;
  };
  const pathTo = (i: number): string[] => {
    const out: string[] = [];
    let cur = i;
    while (cur >= 0) {
      out.push(`${states[cur].scene}${parentLabel[cur] ? ` <- ${parentLabel[cur]}` : ''}`);
      cur = parent[cur];
    }
    return out.reverse();
  };

  const start = newGame(story);
  add(start, -1, '');
  const terminal: number[] = [];
  const endingAt = new Map<number, string>();
  const softlocks: number[] = [];
  // Puzzle bookkeeping: clue seen before solved?
  const clueSeenUnsolved = new Map<string, Set<string>>();
  for (const p of puzzles) clueSeenUnsolved.set(p.id, new Set());
  const scenesReached = new Set<string>();
  let truncated = false;

  for (let q = 0; q < states.length; q++) {
    if (states.length > o.maxStates) {
      truncated = true;
      break;
    }
    const s = states[q];
    const sc = scenes[s.scene];
    scenesReached.add(sc.id);
    for (const p of puzzles) {
      if (!s.flags.has(p.solution)) {
        for (const c of p.clues) {
          if (c.startsWith('flag:') ? s.flags.has(c.slice(5)) : s.seen.has(c)) clueSeenUnsolved.get(p.id)!.add(c);
        }
      }
    }
    if (sc.ending) {
      terminal.push(q);
      endingAt.set(q, sc.ending);
      continue;
    }
    let exits = 0;
    for (const c of sc.choices) {
      if (!evalCond(c.if, s)) continue;
      const n = cloneState(s);
      applyEffects(story, n, c.do);
      enterScene(story, n, c.to);
      const j = add(n, q, `"${c.text}"`);
      edges[q].push({ to: j, weight: paraWords(states[j] === n ? n : n), label: c.text });
      exits++;
    }
    for (const b of sc.branches) {
      if (!evalCond(b.if, s)) continue;
      const n = cloneState(s);
      applyEffects(story, n, b.do);
      if (b.to) enterScene(story, n, b.to);
      const j = add(n, q, `[${b.id}]`);
      if (j !== q) {
        edges[q].push({ to: j, weight: b.to ? paraWords(n) : 0, label: `[${b.id}]` });
        exits++;
      }
    }
    if (exits === 0) softlocks.push(q);
  }

  if (truncated) {
    errors.push({
      code: 'state-explosion',
      message: `Exploration stopped after ${o.maxStates} states. Reduce flags that gate choices, or raise maxStates.`,
    });
  }
  for (const q of softlocks.slice(0, 5)) {
    errors.push({
      code: 'softlock',
      message: `No available choice in "${states[q].scene}" for this state (every exit's condition fails)`,
      where: scenes[states[q].scene].source,
      path: pathTo(q),
    });
  }
  if (softlocks.length > 5) errors.push({ code: 'softlock', message: `...and ${softlocks.length - 5} more softlocked states` });

  // Reverse reachability: every state must be able to reach some ending.
  if (!truncated) {
    const rev: number[][] = states.map(() => []);
    edges.forEach((list, from) => list.forEach((e) => rev[e.to].push(from)));
    const canFinish = new Uint8Array(states.length);
    const stack = [...terminal];
    for (const t of terminal) canFinish[t] = 1;
    while (stack.length) {
      const x = stack.pop()!;
      for (const p of rev[x]) {
        if (!canFinish[p]) {
          canFinish[p] = 1;
          stack.push(p);
        }
      }
    }
    const trapped: number[] = [];
    for (let i = 0; i < states.length; i++) if (!canFinish[i] && !softlocks.includes(i)) trapped.push(i);
    if (trapped.length) {
      errors.push({
        code: 'trap',
        message: `${trapped.length} reachable state(s) can never reach an ending (a loop with no way out). First one is in "${states[trapped[0]].scene}".`,
        where: scenes[states[trapped[0]].scene].source,
        path: pathTo(trapped[0]),
      });
    }
  }

  for (const id of sceneIds) {
    if (!scenesReached.has(id) && !truncated)
      errors.push({ code: 'unreachable-scene', message: `Scene "${id}" can never be reached`, where: scenes[id].source });
  }

  for (const p of puzzles) {
    const solvable = states.some((s) => s.flags.has(p.solution));
    if (!solvable) errors.push({ code: 'puzzle-unsolvable', message: `Puzzle "${p.id}" can never be solved (flag "${p.solution}" is never reached)` });
    const seen = clueSeenUnsolved.get(p.id)!;
    if (seen.size < 2)
      errors.push({
        code: 'puzzle-unclued',
        message: `Puzzle "${p.id}": only ${seen.size} of its clues can be found before it is solved (need 2)`,
      });
  }

  // ---------- shortest reading path (Dijkstra) ----------
  const dist = new Float64Array(states.length).fill(Infinity);
  const prev = new Int32Array(states.length).fill(-1);
  const startWords = paraWords(states[0]);
  dist[0] = startWords;
  const heap = new MinHeap();
  heap.push(0, startWords);
  while (heap.size) {
    const [u, d] = heap.pop()!;
    if (d > dist[u]) continue;
    for (const e of edges[u]) {
      const nd = d + e.weight;
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        prev[e.to] = u;
        heap.push(e.to, nd);
      }
    }
  }
  const endings: EndingReport[] = Object.entries(meta.endings).map(([id, def]) => {
    let best = -1;
    for (const t of terminal) if (endingAt.get(t) === id && (best < 0 || dist[t] < dist[best])) best = t;
    if (best < 0) {
      if (!truncated) errors.push({ code: 'ending-unreachable', message: `Ending "${id}" can never be reached` });
      return { id, title: def.title, reachable: false, shortestWords: 0, shortestMinutes: 0, shortestPath: [] };
    }
    const path: string[] = [];
    for (let x = best; x >= 0; x = prev[x]) path.push(states[x].scene);
    path.reverse();
    const compact = path.filter((sc, i) => i === 0 || sc !== path[i - 1]);
    return {
      id,
      title: def.title,
      reachable: true,
      shortestWords: dist[best],
      shortestMinutes: dist[best] / o.wpm,
      shortestPath: compact,
    };
  });

  const reachableEndings = endings.filter((e) => e.reachable);
  const shortest = reachableEndings.reduce<EndingReport | null>((a, b) => (!a || b.shortestWords < a.shortestWords ? b : a), null);
  const shortestMinutes = shortest ? shortest.shortestMinutes : 0;

  // ---------- thresholds from the Game Standard ----------
  const words = totalWords();
  if (words < o.minWords) errors.push({ code: 'too-short', message: `Story has ${words} words; the standard asks for at least ${o.minWords}` });
  if (sceneIds.length < o.minScenes) errors.push({ code: 'too-few-scenes', message: `Story has ${sceneIds.length} scenes; the standard asks for at least ${o.minScenes}` });
  if (Object.keys(meta.endings).length < o.minEndings)
    errors.push({ code: 'too-few-endings', message: `Story has ${Object.keys(meta.endings).length} endings; the standard asks for at least ${o.minEndings}` });
  if (shortest && shortestMinutes < o.minShortestMinutes)
    errors.push({
      code: 'rushable',
      message: `Shortest path to an ending ("${shortest.id}") reads in ${shortestMinutes.toFixed(1)} min; the standard asks for at least ${o.minShortestMinutes}`,
      path: shortest.shortestPath,
    });

  // ---------- sampled playthroughs: how much does one run see? ----------
  const sampleStats = samplePlaythroughs(story, o.samples, o.seed, words);

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    endings,
    stats: {
      scenes: sceneIds.length,
      words,
      wordsByAct: wordsByAct(),
      states: states.length,
      shortestMinutes,
      shortestEnding: shortest?.id ?? null,
      wpm: o.wpm,
      ...sampleStats,
    },
  };
}

function samplePlaythroughs(story: StoryData, n: number, seed: number, totalWords: number) {
  const rng = createRng(seed);
  let sumWords = 0;
  let maxCov = 0;
  let sumCov = 0;
  let runs = 0;
  for (let r = 0; r < n; r++) {
    const s = newGame(story);
    const seenScenes = new Set<string>([s.scene]);
    let steps = 0;
    let finished = false;
    while (steps++ < 5000) {
      const sc = story.scenes[s.scene];
      if (sc.ending) {
        finished = true;
        break;
      }
      const options: (() => void)[] = [];
      const fresh: (() => void)[] = [];
      for (const c of sc.choices) {
        if (!evalCond(c.if, s)) continue;
        const go = () => {
          applyEffects(story, s, c.do);
          enterScene(story, s, c.to);
        };
        options.push(go);
        if (!seenScenes.has(c.to)) fresh.push(go);
      }
      for (const b of sc.branches) {
        if (!evalCond(b.if, s)) continue;
        const go = () => {
          applyEffects(story, s, b.do);
          if (b.to) enterScene(story, s, b.to);
        };
        options.push(go);
        if (b.to && !seenScenes.has(b.to)) fresh.push(go);
      }
      if (!options.length) break;
      // Players lean toward the unexplored, but not always.
      const pool = fresh.length && rng.chance(0.75) ? fresh : options;
      rng.pick(pool)();
      seenScenes.add(s.scene);
    }
    if (!finished) continue;
    runs++;
    let w = 0;
    for (const id of seenScenes) w += sceneWords(story.scenes[id]);
    sumWords += w;
    const cov = totalWords ? w / totalWords : 0;
    sumCov += cov;
    maxCov = Math.max(maxCov, cov);
  }
  return {
    sampledRuns: runs,
    avgRunWords: runs ? Math.round(sumWords / runs) : 0,
    maxRunCoverage: maxCov,
    avgRunCoverage: runs ? sumCov / runs : 0,
  };
}

class MinHeap {
  private a: [number, number][] = [];
  get size() {
    return this.a.length;
  }
  push(v: number, p: number) {
    const a = this.a;
    a.push([v, p]);
    let i = a.length - 1;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (a[j][1] <= a[i][1]) break;
      [a[i], a[j]] = [a[j], a[i]];
      i = j;
    }
  }
  pop(): [number, number] | undefined {
    const a = this.a;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][1] < a[m][1]) m = l;
        if (r < a.length && a[r][1] < a[m][1]) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

export function formatReport(r: ValidationReport, title = 'Story'): string {
  const lines: string[] = [];
  const s = r.stats;
  lines.push(`${title}: ${r.ok ? 'PASS' : 'FAIL'}`);
  lines.push(
    `  scenes ${s.scenes} · words ${s.words} · states explored ${s.states} · reading speed ${s.wpm} wpm`,
  );
  lines.push(`  words by act: ${Object.entries(s.wordsByAct).map(([a, w]) => `${a}:${w}`).join('  ')}`);
  if (r.endings.length) {
    lines.push('  endings (shortest reading path):');
    for (const e of r.endings) {
      lines.push(
        `    ${e.reachable ? '✓' : '✗'} ${e.id.padEnd(18)} ${e.reachable ? `${e.shortestMinutes.toFixed(1)} min · ${Math.round(e.shortestWords)} words · ${e.shortestPath.length} scenes` : 'unreachable'}`,
      );
    }
    lines.push(`  shortest path to any ending: ${s.shortestMinutes.toFixed(1)} min (${s.shortestEnding})`);
  }
  if (s.sampledRuns) {
    lines.push(
      `  sampled runs ${s.sampledRuns}: avg ${s.avgRunWords} words read (${(s.avgRunCoverage * 100).toFixed(0)}% of story), best single run ${(s.maxRunCoverage * 100).toFixed(0)}%`,
    );
  }
  for (const e of r.errors) {
    lines.push(`  ERROR [${e.code}] ${e.message}${e.where ? ` (${e.where})` : ''}`);
    if (e.path) lines.push(`        path: ${e.path.slice(-12).join(' → ')}`);
  }
  for (const w of r.warnings) lines.push(`  warn  [${w.code}] ${w.message}`);
  return lines.join('\n');
}

export { condToString };
