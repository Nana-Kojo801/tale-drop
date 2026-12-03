import { parseCond, parseEffects, type Branch, type Cond, type StoryData } from '@taledrop/game-kit';
import signalData from './signals.json' with { type: 'json' };

export interface SignalDef {
  label: string;
  range: 'long' | 'medium' | 'ship';
  freq: number;
  width: number;
  strength: number;
  kind: 'voice' | 'music' | 'morse' | 'beacon';
  voice: string;
  scene: string;
  if?: string;
  do?: string;
  knownIf: string;
}

export const signals = signalData.signals as Record<string, SignalDef>;
export const ranges = signalData.ranges;
export const printed = signalData.printed;

/**
 * Each receiver scene lists the signals on the air (`data.signals`). Every
 * signal becomes a mechanic branch "sig:<id>": open while the signal is on
 * the air and not yet heard; taking it marks it heard and plays its scene.
 * The validator then treats every tunable signal as an exit.
 */
export default function transform(story: StoryData): StoryData {
  for (const [id, s] of Object.entries(signals)) {
    story.meta.flags[`heard_${id}`] = `Heard on the receiver: ${s.label}`;
  }
  for (const scene of Object.values(story.scenes)) {
    const list = scene.data?.signals;
    if (!list) continue;
    for (const id of list.split(',').map((x) => x.trim()).filter(Boolean)) {
      const s = signals[id];
      if (!s) throw new Error(`${scene.source}: unknown signal "${id}"`);
      const notHeard: Cond = { t: 'not', c: { t: 'flag', name: `heard_${id}` } };
      const cond: Cond = s.if ? { t: 'and', cs: [parseCond(s.if), notHeard] } : notHeard;
      const branch: Branch = {
        id: `sig:${id}`,
        to: s.scene,
        if: cond,
        ifSrc: `${s.if ? s.if + ' & ' : ''}!flag:heard_${id}`,
        do: [{ op: 'set', flag: `heard_${id}` }, ...parseEffects(s.do ?? '')],
      };
      scene.branches.push(branch);
    }
  }
  return story;
}
