/** Shared story data model. Every game's story compiles to this shape. */

export type Effect =
  | { op: 'set'; flag: string }
  | { op: 'clear'; flag: string }
  | { op: 'add'; item: string }
  | { op: 'drop'; item: string }
  | { op: 'var'; name: string; mode: '+' | '-' | '='; value: number };

export type Cond =
  | { t: 'flag'; name: string }
  | { t: 'item'; name: string }
  | { t: 'seen'; scene: string }
  | { t: 'var'; name: string; cmp: '>=' | '<=' | '>' | '<' | '==' | '!='; value: number }
  | { t: 'not'; c: Cond }
  | { t: 'and'; cs: Cond[] }
  | { t: 'or'; cs: Cond[] }
  | { t: 'true' };

export interface Paragraph {
  text: string;
  /** `first`: only on the first visit to the scene. `again`: only on later visits. */
  when?: 'first' | 'again';
  if?: Cond;
  /** Source form of the condition, kept for error messages. */
  ifSrc?: string;
}

export interface Choice {
  id: string;
  text: string;
  to: string;
  if?: Cond;
  ifSrc?: string;
  do: Effect[];
  /** When set, the choice is shown disabled with this note instead of hidden. */
  locked?: string;
  /** Optional visibility gate: when false the choice is hidden even if it has a locked note. */
  show?: Cond;
  showSrc?: string;
}

/**
 * A mechanic-driven exit: the game's own UI (a dial, a siege, a puzzle)
 * decides when to take it. The validator treats every branch as possible.
 * Without `to`, the effects apply and the scene stays put.
 */
export interface Branch {
  id: string;
  to?: string;
  if?: Cond;
  ifSrc?: string;
  do: Effect[];
}

export interface Scene {
  id: string;
  act: number;
  title?: string;
  place?: string;
  time?: string;
  music?: string;
  checkpoint?: boolean;
  ending?: string;
  mechanic?: string;
  /** Free-form per-scene data for the game (for example, which signals a dial can find). */
  data?: Record<string, string>;
  enter: Effect[];
  paras: Paragraph[];
  choices: Choice[];
  branches: Branch[];
  /** file:line for error messages */
  source?: string;
}

export interface VarDef {
  initial: number;
  min: number;
  max: number;
  desc?: string;
}

export interface EndingDef {
  title: string;
  family?: string;
  summary?: string;
}

export interface ItemDef {
  name: string;
  desc?: string;
}

export interface PuzzleDef {
  id: string;
  /** Flag that is set when the puzzle is solved. */
  solution: string;
  /** Scenes (or `flag:` ids) that clue the answer. At least two. */
  clues: string[];
  desc?: string;
}

export interface StoryMeta {
  title: string;
  start: string;
  /** Reading speed used for time estimates. */
  wpm?: number;
  flags: Record<string, string>;
  items: Record<string, ItemDef>;
  vars: Record<string, VarDef>;
  endings: Record<string, EndingDef>;
  puzzles?: PuzzleDef[];
  /** Anything else the game wants to keep with its story (journal entries, signals...). */
  extra?: Record<string, unknown>;
}

export interface StoryData {
  meta: StoryMeta;
  scenes: Record<string, Scene>;
}

export interface GameState {
  scene: string;
  flags: string[];
  items: string[];
  vars: Record<string, number>;
  seen: string[];
  firstVisit?: boolean;
}
