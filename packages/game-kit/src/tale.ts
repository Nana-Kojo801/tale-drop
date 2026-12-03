import { parseCond, parseEffects, StoryError } from './expr.ts';
import type { Branch, Choice, Paragraph, Scene, StoryData, StoryMeta } from './types.ts';

/**
 * The .tale format: plain text that is pleasant to write prose in.
 *
 *   === scene_id
 *   act: 1
 *   place: Control tower
 *   time: 2340
 *   music: slack
 *   checkpoint
 *   mechanic: dial
 *   data.signals: forecast, foreland
 *   enter: set:arrived, add:torch
 *   ending: lantern
 *   ---
 *   A paragraph. Paragraphs are separated by blank lines and may wrap
 *   across several source lines.
 *
 *   [if flag:met_lenny] A paragraph that only shows when the condition holds.
 *   [first] Only on the first visit.   [again] Only on a return visit.
 *   [again] [if flag:x] Both can combine, in that order.
 *
 *   * Choice text -> target_scene
 *     if: item:rope & !flag:cut
 *     do: set:cut, drop:rope
 *     locked: Shown disabled, with this note, when the condition fails.
 *     show: flag:x   (only list the choice at all when this holds)
 *
 *   + branch_id -> target_scene      (mechanic exit; "-> ." or no arrow = stay)
 *     if: ...
 *     do: ...
 *
 * Lines starting with `//` are comments. A file may start with `act: N`
 * before its first scene to set the default act for the file.
 */
export function parseTale(src: string, file = 'story.tale'): Scene[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const scenes: Scene[] = [];
  let fileAct = 0;
  let cur: Scene | null = null;
  let mode: 'header' | 'body' = 'header';
  let para: string[] = [];
  let paraCond: { c: Paragraph['if']; src?: string } | null = null;
  let paraWhen: Paragraph['when'] | undefined;
  let lastOpt: Choice | Branch | null = null;
  let choiceCount = 0;

  const err = (ln: number, msg: string): never => {
    throw new StoryError(`${file}:${ln + 1}: ${msg}`);
  };

  const flushPara = () => {
    if (!cur || para.length === 0) {
      para = [];
      return;
    }
    const text = para.join(' ').replace(/\s+/g, ' ').trim();
    if (text) {
      const p: Paragraph = { text };
      if (paraCond) {
        p.if = paraCond.c;
        p.ifSrc = paraCond.src;
      }
      if (paraWhen) p.when = paraWhen;
      cur.paras.push(p);
    }
    para = [];
    paraCond = null;
    paraWhen = undefined;
  };

  lines.forEach((raw, ln) => {
    let line = raw.replace(/\s+$/, '');
    if (/^\s*\/\//.test(line)) return;

    const head = /^===\s*([A-Za-z0-9_]+)\s*$/.exec(line);
    if (head) {
      flushPara();
      cur = {
        id: head[1],
        act: fileAct,
        enter: [],
        paras: [],
        choices: [],
        branches: [],
        source: `${file}:${ln + 1}`,
      };
      scenes.push(cur);
      mode = 'header';
      lastOpt = null;
      choiceCount = 0;
      return;
    }

    if (!cur) {
      const m = /^act:\s*(\d+)\s*$/.exec(line.trim());
      if (m) fileAct = Number(m[1]);
      else if (line.trim()) err(ln, 'Text before the first "=== scene" header');
      return;
    }
    const scene: Scene = cur;

    if (mode === 'header') {
      const t = line.trim();
      if (t === '---') {
        mode = 'body';
        return;
      }
      if (!t) return;
      if (t === 'checkpoint') {
        scene.checkpoint = true;
        return;
      }
      const kv = /^([a-z.A-Z_]+):\s*(.*)$/.exec(t);
      if (!kv) return err(ln, `Expected "key: value" or "---" in the header of ${scene.id}`);
      const [, k, v] = kv;
      try {
        if (k === 'act') scene.act = Number(v);
        else if (k === 'title') scene.title = v;
        else if (k === 'place') scene.place = v;
        else if (k === 'time') scene.time = v;
        else if (k === 'music') scene.music = v;
        else if (k === 'ending') scene.ending = v;
        else if (k === 'mechanic') scene.mechanic = v;
        else if (k === 'enter') scene.enter.push(...parseEffects(v));
        else if (k.startsWith('data.')) (scene.data ??= {})[k.slice(5)] = v;
        else err(ln, `Unknown header key "${k}"`);
      } catch (e) {
        if (e instanceof StoryError && !e.message.startsWith(file)) err(ln, e.message);
        throw e;
      }
      return;
    }

    // body
    const opt = /^([*+])\s+(.*?)(?:\s*->\s*([A-Za-z0-9_.]+))?\s*$/.exec(line);
    if (opt && !line.startsWith(' ')) {
      flushPara();
      const [, kind, text, target] = opt;
      if (kind === '*') {
        if (!target) err(ln, `Choice "${text}" has no "-> target"`);
        const c: Choice = { id: `${scene.id}#${choiceCount++}`, text, to: target, do: [] };
        scene.choices.push(c);
        lastOpt = c;
      } else {
        const b: Branch = { id: text.trim(), do: [] };
        if (target && target !== '.') b.to = target;
        scene.branches.push(b);
        lastOpt = b;
      }
      return;
    }
    const sub = /^\s+(if|do|locked|show):\s*(.*)$/.exec(line);
    if (sub && lastOpt) {
      const [, k, v] = sub;
      try {
        if (k === 'if') {
          lastOpt.if = parseCond(v);
          lastOpt.ifSrc = v;
        } else if (k === 'do') lastOpt.do.push(...parseEffects(v));
        else if (!('text' in lastOpt)) err(ln, `"${k}:" only applies to choices`);
        else if (k === 'locked') lastOpt.locked = v;
        else {
          lastOpt.show = parseCond(v);
          lastOpt.showSrc = v;
        }
      } catch (e) {
        if (e instanceof StoryError && !e.message.startsWith(file)) err(ln, e.message);
        throw e;
      }
      return;
    }
    if (lastOpt && line.trim()) {
      err(ln, `Prose after the choices of ${scene.id}. Choices must come last in a scene.`);
    }
    if (!line.trim()) {
      flushPara();
      return;
    }
    const when = /^\[(first|again)\]\s*(.*)$/.exec(line.trim());
    if (when && para.length === 0) {
      paraWhen = when[1] as 'first';
      line = when[2];
    }
    const cond = /^\[if\s+([^\]]+)\]\s*(.*)$/.exec(line.trim());
    if (cond && para.length === 0) {
      try {
        paraCond = { c: parseCond(cond[1]), src: cond[1] };
      } catch (e) {
        err(ln, (e as Error).message);
      }
      para.push(cond[2]);
      return;
    }
    para.push(line.trim());
  });
  flushPara();
  return scenes;
}

export interface StorySources {
  meta: StoryMeta;
  /** file name -> .tale source */
  tales: Record<string, string>;
}

/** Parse every .tale file and assemble StoryData. Throws on duplicate scene ids. */
export function buildStory({ meta, tales }: StorySources): StoryData {
  const scenes: Record<string, Scene> = {};
  for (const name of Object.keys(tales).sort()) {
    for (const s of parseTale(tales[name], name)) {
      if (scenes[s.id]) throw new StoryError(`Duplicate scene "${s.id}" (${scenes[s.id].source} and ${s.source})`);
      scenes[s.id] = s;
    }
  }
  return { meta, scenes };
}

const MARKUP = /[*_`#>\[\]]/g;

export function countWords(text: string): number {
  const t = text.replace(MARKUP, ' ').trim();
  if (!t) return 0;
  return t.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}
