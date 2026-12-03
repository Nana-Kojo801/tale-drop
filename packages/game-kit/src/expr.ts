import type { Cond, Effect } from './types.ts';

export class StoryError extends Error {}

/**
 * Condition grammar:
 *   or    := and ('|' and)*
 *   and   := unary ('&' unary)*
 *   unary := '!' unary | '(' or ')' | term
 *   term  := flag:NAME | item:NAME | seen:SCENE | var:NAME OP NUMBER | true
 */
export function parseCond(src: string): Cond {
  const s = src.trim();
  let i = 0;
  const ws = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const fail = (msg: string): never => {
    throw new StoryError(`${msg} in condition "${src}" at ${i}`);
  };
  function or(): Cond {
    const cs = [and()];
    ws();
    while (s[i] === '|') {
      i++;
      cs.push(and());
      ws();
    }
    return cs.length === 1 ? cs[0] : { t: 'or', cs };
  }
  function and(): Cond {
    const cs = [unary()];
    ws();
    while (s[i] === '&') {
      i++;
      cs.push(unary());
      ws();
    }
    return cs.length === 1 ? cs[0] : { t: 'and', cs };
  }
  function unary(): Cond {
    ws();
    if (s[i] === '!') {
      i++;
      return { t: 'not', c: unary() };
    }
    if (s[i] === '(') {
      i++;
      const c = or();
      ws();
      if (s[i] !== ')') fail('Expected ")"');
      i++;
      return c;
    }
    return term();
  }
  function term(): Cond {
    ws();
    const m = /^(flag|item|seen|var):([A-Za-z0-9_.-]+)/.exec(s.slice(i));
    if (!m) {
      if (s.slice(i, i + 4) === 'true') {
        i += 4;
        return { t: 'true' };
      }
      if (s.slice(i, i + 5) === 'false') {
        i += 5;
        return { t: 'not', c: { t: 'true' } };
      }
      return fail('Expected flag:, item:, seen:, var:, true or false');
    }
    i += m[0].length;
    const [, kind, name] = m;
    if (kind === 'var') {
      ws();
      const op = /^(>=|<=|==|!=|>|<)\s*(-?\d+)/.exec(s.slice(i));
      if (!op) return fail(`Expected comparison after var:${name}`);
      i += op[0].length;
      return { t: 'var', name, cmp: op[1] as '>=', value: Number(op[2]) };
    }
    if (kind === 'flag') return { t: 'flag', name };
    if (kind === 'item') return { t: 'item', name };
    return { t: 'seen', scene: name };
  }
  const c = or();
  ws();
  if (i < s.length) fail('Unexpected text');
  return c;
}

/** Effects list: "set:a, add:rope, var:trust+1, var:hp=3, clear:b, drop:rope" */
export function parseEffects(src: string): Effect[] {
  return src
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      let m = /^(set|clear):([A-Za-z0-9_.-]+)$/.exec(p);
      if (m) return { op: m[1] as 'set', flag: m[2] };
      m = /^(add|drop):([A-Za-z0-9_.-]+)$/.exec(p);
      if (m) return { op: m[1] as 'add', item: m[2] };
      m = /^var:([A-Za-z0-9_.-]+)\s*([+\-=])\s*(\d+)$/.exec(p);
      if (m) return { op: 'var', name: m[1], mode: m[2] as '+', value: Number(m[3]) };
      throw new StoryError(`Bad effect "${p}"`);
    });
}

export function condToString(c: Cond): string {
  switch (c.t) {
    case 'flag':
      return `flag:${c.name}`;
    case 'item':
      return `item:${c.name}`;
    case 'seen':
      return `seen:${c.scene}`;
    case 'var':
      return `var:${c.name}${c.cmp}${c.value}`;
    case 'not':
      return `!${condToString(c.c)}`;
    case 'and':
      return c.cs.map(condToString).join(' & ');
    case 'or':
      return `(${c.cs.map(condToString).join(' | ')})`;
    case 'true':
      return 'true';
  }
}

/** Visits every leaf so the validator can find which names matter. */
export function walkCond(c: Cond | undefined, fn: (leaf: Cond) => void): void {
  if (!c) return;
  if (c.t === 'not') walkCond(c.c, fn);
  else if (c.t === 'and' || c.t === 'or') c.cs.forEach((x) => walkCond(x, fn));
  else fn(c);
}
