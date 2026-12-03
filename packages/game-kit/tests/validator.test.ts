import { describe, expect, it } from 'vitest';
import { buildStory, parseTale, validateStory, parseCond, evalCond, newGame, choose, visibleParagraphs, visibleChoices, createRng, initialState } from '../src/index.ts';
import type { StoryMeta } from '../src/index.ts';

const loose = { minWords: 0, minScenes: 0, minEndings: 1, minShortestMinutes: 0, samples: 20 };

function meta(partial: Partial<StoryMeta> = {}): StoryMeta {
  return {
    title: 'T',
    start: 'a',
    flags: {},
    items: {},
    vars: {},
    endings: { win: { title: 'Win' } },
    ...partial,
  };
}

describe('.tale parser', () => {
  it('parses headers, conditional paragraphs, choices and branches', () => {
    const [s] = parseTale(`act: 2
=== dock
place: The dock
checkpoint
enter: set:arrived
---
Rain on the
tarpaulin.

[if flag:arrived] You are here.

[first] New here.

* Climb the ladder -> top
  if: item:rope
  do: set:climbed, var:trust+1
  locked: You need a rope.
+ found_signal -> .
  do: set:heard
`);
    expect(s.act).toBe(2);
    expect(s.checkpoint).toBe(true);
    expect(s.paras.map((p) => p.text)).toEqual(['Rain on the tarpaulin.', 'You are here.', 'New here.']);
    expect(s.paras[1].ifSrc).toBe('flag:arrived');
    expect(s.paras[2].when).toBe('first');
    expect(s.choices[0]).toMatchObject({ text: 'Climb the ladder', to: 'top', locked: 'You need a rope.' });
    expect(s.choices[0].do).toHaveLength(2);
    expect(s.branches[0]).toMatchObject({ id: 'found_signal' });
    expect(s.branches[0].to).toBeUndefined();
  });

  it('reports file and line for bad syntax', () => {
    expect(() => parseTale('=== a\n---\nText\n* Go -> b\n  if: flag:\n', 'x.tale')).toThrow(/x\.tale:5/);
    expect(() => parseTale('=== a\nbogus: 1\n---\n', 'x.tale')).toThrow(/Unknown header key/);
  });
});

describe('conditions', () => {
  it('handles precedence, negation and comparisons', () => {
    const s = initialState(buildStory({ meta: meta({ vars: { t: { initial: 2, min: 0, max: 5 } } }), tales: { a: '=== a\n---\nx\n' } }));
    s.flags.add('a');
    expect(evalCond(parseCond('flag:a & !flag:b'), s)).toBe(true);
    expect(evalCond(parseCond('flag:b | flag:a & var:t>=2'), s)).toBe(true);
    expect(evalCond(parseCond('(flag:b | flag:a) & var:t>2'), s)).toBe(false);
    expect(evalCond(parseCond('true'), s)).toBe(true);
    expect(evalCond(parseCond('false'), s)).toBe(false);
    expect(evalCond(parseCond('!false & flag:a'), s)).toBe(true);
  });
});

describe('validator', () => {
  it('passes a small winnable story and measures the shortest path', () => {
    const story = buildStory({
      meta: meta({ flags: { key: 'has key' } }),
      tales: {
        'a.tale': `=== a
---
one two three four
* Take key -> b
  do: set:key
* Skip -> b
=== b
---
five six
* Open door -> win
  if: flag:key
* Go back -> a
=== win
ending: win
---
seven
`,
      },
    });
    const r = validateStory(story, loose);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.endings[0].reachable).toBe(true);
    // a(4) + b(2) + win(1)
    expect(r.endings[0].shortestWords).toBe(7);
  });

  it('finds softlocks: an item the player can permanently miss', () => {
    const story = buildStory({
      meta: meta({ items: { key: { name: 'Key' } } }),
      tales: {
        'a.tale': `=== a
---
Hall.
* Take key -> b
  do: add:key
* Run on -> b
=== b
---
Door.
* Open -> win
  if: item:key
=== win
ending: win
---
Done.
`,
      },
    });
    const r = validateStory(story, loose);
    expect(r.errors.map((e) => e.code)).toContain('softlock');
    expect(r.errors.find((e) => e.code === 'softlock')!.path!.join(' ')).toContain('Run on');
  });

  it('finds loops with no way out, missing scenes and undeclared names', () => {
    const trap = buildStory({
      meta: meta({ flags: { f: '' } }),
      tales: { 'a.tale': `=== a\n---\nA\n* left -> b\n* right -> win\n  if: !flag:f\n=== b\nenter: set:f\n---\nB\n* back -> a\n=== win\nending: win\n---\nW\n` },
    });
    expect(validateStory(trap, loose).errors.map((e) => e.code)).toContain('trap');

    const broken = buildStory({ meta: meta(), tales: { 'a.tale': `=== a\n---\nA\n* go -> nowhere\n  do: set:ghost\n=== win\nending: win\n---\nW\n` } });
    const codes = validateStory(broken, loose).errors.map((e) => e.code);
    expect(codes).toContain('missing-scene');
    expect(codes).toContain('undeclared-flag');
  });

  it('checks that puzzles are clued before they are solved', () => {
    const story = buildStory({
      meta: meta({ flags: { solved: '' }, puzzles: [{ id: 'p', solution: 'solved', clues: ['clue1', 'clue2'] }] }),
      tales: {
        'a.tale': `=== a\n---\nA\n* look -> clue1\n=== clue1\n---\nC1\n* solve -> win\n  do: set:solved\n* more -> clue2\n=== clue2\n---\nC2\n* solve -> win\n  do: set:solved\n=== win\nending: win\n---\nW\n`,
      },
    });
    expect(validateStory(story, loose).errors).toEqual([]);
    const lazy = buildStory({
      meta: meta({ flags: { solved: '' }, puzzles: [{ id: 'p', solution: 'solved', clues: ['a', 'win'] }] }),
      tales: { 'a.tale': `=== a\n---\nA\n* solve -> win\n  do: set:solved\n=== win\nending: win\n---\nW\n` },
    });
    expect(validateStory(lazy, loose).errors.map((e) => e.code)).toContain('puzzle-unclued');
  });

  it('enforces the length rules of the standard', () => {
    const story = buildStory({ meta: meta(), tales: { 'a.tale': `=== a\n---\nShort.\n* end -> win\n=== win\nending: win\n---\nW\n` } });
    const codes = validateStory(story, { samples: 5 }).errors.map((e) => e.code);
    expect(codes).toEqual(expect.arrayContaining(['too-short', 'too-few-scenes', 'too-few-endings', 'rushable']));
  });
});

describe('runtime', () => {
  it('shows first-visit and return-visit text', () => {
    const story = buildStory({
      meta: meta(),
      tales: { 'a.tale': `=== a\n---\n[first] Hello.\n\n[again] Back again.\n* loop -> a\n* end -> win\n=== win\nending: win\n---\nW\n` },
    });
    const s = newGame(story);
    expect(visibleParagraphs(story.scenes.a, s).map((p) => p.text)).toEqual(['Hello.']);
    choose(story, s, story.scenes.a.choices[0]);
    expect(visibleParagraphs(story.scenes.a, s).map((p) => p.text)).toEqual(['Back again.']);
  });

  it('hides choices whose show condition fails, and shows locked ones whose show holds', () => {
    const story = buildStory({
      meta: meta({ flags: { a: '', b: '' } }),
      tales: { 'a.tale': `=== a\nenter: set:a\n---\nA\n* Hidden -> win\n  if: flag:b\n  show: flag:b\n  locked: no\n* Locked -> win\n  if: flag:b\n  show: flag:a\n  locked: Need b.\n* Go -> win\n  do: set:b\n=== win\nending: win\n---\nW\n` },
    });
    const s = newGame(story);
    const views = visibleChoices(story.scenes.a, s);
    expect(views.map((v) => [v.choice.text, v.enabled])).toEqual([['Locked', false], ['Go', true]]);
  });

  it('seeded rng is deterministic', () => {
    const a = createRng('lantern');
    const b = createRng('lantern');
    expect([a.next(), a.next(), a.int(1, 6)]).toEqual([b.next(), b.next(), b.int(1, 6)]);
  });
});

import { libraryHref } from '../src/index.ts';
describe('libraryHref', () => {
  it('strips play/<slug>/ from the game base', () => {
    expect(libraryHref('/tale-drop/play/001-x/')).toBe('/tale-drop/');
    expect(libraryHref('/play/001-x/')).toBe('/');
    expect(libraryHref('/play/001-x')).toBe('/');
    expect(libraryHref('/')).toBe('/');
  });
});
