import type { Choice, Cond, Effect, GameState, Paragraph, Scene, StoryData } from './types.ts';

/** Fast lookup form of GameState used while playing and validating. */
export interface LiveState {
  scene: string;
  flags: Set<string>;
  items: Set<string>;
  vars: Record<string, number>;
  seen: Set<string>;
  /** True while showing a scene the player had not seen before this entry. */
  firstVisit: boolean;
}

export function initialState(story: StoryData): LiveState {
  const vars: Record<string, number> = {};
  for (const [k, v] of Object.entries(story.meta.vars)) vars[k] = v.initial;
  return { scene: story.meta.start, flags: new Set(), items: new Set(), vars, seen: new Set(), firstVisit: true };
}

export function evalCond(c: Cond | undefined, s: LiveState): boolean {
  if (!c) return true;
  switch (c.t) {
    case 'true':
      return true;
    case 'flag':
      return s.flags.has(c.name);
    case 'item':
      return s.items.has(c.name);
    case 'seen':
      return s.seen.has(c.scene);
    case 'not':
      return !evalCond(c.c, s);
    case 'and':
      return c.cs.every((x) => evalCond(x, s));
    case 'or':
      return c.cs.some((x) => evalCond(x, s));
    case 'var': {
      const v = s.vars[c.name] ?? 0;
      switch (c.cmp) {
        case '>=':
          return v >= c.value;
        case '<=':
          return v <= c.value;
        case '>':
          return v > c.value;
        case '<':
          return v < c.value;
        case '==':
          return v === c.value;
        case '!=':
          return v !== c.value;
      }
    }
  }
}

export function applyEffects(story: StoryData, s: LiveState, effects: Effect[]): void {
  for (const e of effects) {
    switch (e.op) {
      case 'set':
        s.flags.add(e.flag);
        break;
      case 'clear':
        s.flags.delete(e.flag);
        break;
      case 'add':
        s.items.add(e.item);
        break;
      case 'drop':
        s.items.delete(e.item);
        break;
      case 'var': {
        const def = story.meta.vars[e.name];
        const cur = s.vars[e.name] ?? 0;
        let next = e.mode === '=' ? e.value : e.mode === '+' ? cur + e.value : cur - e.value;
        if (def) next = Math.min(def.max, Math.max(def.min, next));
        s.vars[e.name] = next;
        break;
      }
    }
  }
}

/** Move to a scene: run its enter effects and mark it seen. */
export function enterScene(story: StoryData, s: LiveState, sceneId: string): void {
  const scene = story.scenes[sceneId];
  s.scene = sceneId;
  s.firstVisit = !s.seen.has(sceneId);
  if (!scene) return;
  applyEffects(story, s, scene.enter);
  s.seen.add(sceneId);
}

export function visibleParagraphs(scene: Scene, s: LiveState): Paragraph[] {
  return scene.paras.filter(
    (p) => evalCond(p.if, s) && (!p.when || (p.when === 'first') === s.firstVisit),
  );
}

export interface ChoiceView {
  choice: Choice;
  enabled: boolean;
}

/** Choices to render: enabled ones, plus locked ones that carry a note. */
export function visibleChoices(scene: Scene, s: LiveState): ChoiceView[] {
  const out: ChoiceView[] = [];
  for (const c of scene.choices) {
    if (c.show && !evalCond(c.show, s)) continue;
    const ok = evalCond(c.if, s);
    if (ok) out.push({ choice: c, enabled: true });
    else if (c.locked) out.push({ choice: c, enabled: false });
  }
  return out;
}

export function choose(story: StoryData, s: LiveState, choice: Choice): void {
  applyEffects(story, s, choice.do);
  enterScene(story, s, choice.to);
}

/** Take a mechanic branch by id. Returns false if it is not available. */
export function takeBranch(story: StoryData, s: LiveState, branchId: string): boolean {
  const scene = story.scenes[s.scene];
  const b = scene?.branches.find((x) => x.id === branchId);
  if (!b || !evalCond(b.if, s)) return false;
  applyEffects(story, s, b.do);
  if (b.to) enterScene(story, s, b.to);
  return true;
}

export function cloneState(s: LiveState): LiveState {
  return {
    scene: s.scene,
    flags: new Set(s.flags),
    items: new Set(s.items),
    vars: { ...s.vars },
    seen: new Set(s.seen),
    firstVisit: s.firstVisit,
  };
}

export function toSerializable(s: LiveState): GameState {
  return {
    scene: s.scene,
    flags: [...s.flags].sort(),
    items: [...s.items].sort(),
    vars: { ...s.vars },
    seen: [...s.seen],
    firstVisit: s.firstVisit,
  };
}

export function fromSerializable(story: StoryData, g: GameState): LiveState | null {
  if (!g || typeof g.scene !== 'string' || !story.scenes[g.scene]) return null;
  const base = initialState(story);
  return {
    scene: g.scene,
    flags: new Set(Array.isArray(g.flags) ? g.flags.filter((x) => typeof x === 'string') : []),
    items: new Set(Array.isArray(g.items) ? g.items.filter((x) => typeof x === 'string') : []),
    vars: { ...base.vars, ...(g.vars && typeof g.vars === 'object' ? g.vars : {}) },
    seen: new Set(Array.isArray(g.seen) ? g.seen.filter((x) => typeof x === 'string') : []),
    firstVisit: typeof g.firstVisit === 'boolean' ? g.firstVisit : false,
  };
}

/** A fresh run: initial values, then the start scene's enter effects. */
export function newGame(story: StoryData): LiveState {
  const s = initialState(story);
  enterScene(story, s, story.meta.start);
  return s;
}
