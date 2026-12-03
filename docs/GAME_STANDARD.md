# Tale Drop Game Standard

This document governs every Tale Drop game. It is both the quality bar and the instructions for generating a game. Follow the stages in order. Commit the output of each stage.

## 0. Mindset

Every game is a real release. A stranger will play it, probably on a phone, probably late at night, and they should finish it thinking a person with taste made it. Never settle for the first idea or the first sentence. Specific beats generic every time.

Common ways these games go wrong, to avoid from the start: the story drifts and forgets its own facts; tone whiplash; long exposition before anything happens; a puzzle whose answer was never fairly clued; choices that don't matter; the interface that looks like every other app; an ending that arrives after twenty minutes.

## 1. Stage 1: Creative brief (`BRIEF.md`)

1. Read every `games/*/game.json`. List the last four games' genre, primary mechanic, setting, tone and UI concept.
2. Choose this game's genre, setting, primary mechanic, optional secondary mechanic, tone and UI concept so that it differs from the last four on **at least three** of those. The primary mechanic must be clearly different from recent games.
3. Write down the **emotional promise**: what should the player feel at the end that they did not feel at the start?
4. Decide: standalone, or sequel to a specific earlier game. If sequel, name the parent and list which of its carryover flags you will read, and define the default canon for players with no data.
5. State the length target (see section 4).

Idea menus (starting points, not limits):
- **Genres:** mystery, survival, heist, horror, expedition, political intrigue, dungeon crawl, cozy, time loop, courtroom, space station, sea voyage, spy thriller, small-town secrets, post-collapse road trip, folklore, workplace comedy with stakes.
- **Mechanics:** inventory and lock puzzles, resource management, relationship or trust meters, deduction board, knowledge that persists across a time loop, crafting, stealth, turn-based combat, dialogue duels, fogged map exploration, party management, bartering and trade, timed shift schedules, radio or code-breaking.
- **Settings:** avoid defaulting to generic medieval fantasy or generic cyberpunk. Pick a specific place, era and texture, and research its real details from your own knowledge.

## 2. Stage 2: Design lock (`DESIGN.md`)

All of this is decided **before any scene prose is written.** This is what stops drift.

1. **Premise and stakes.** What does the player want, what stands in the way, what is lost if they fail?
2. **Endings.** At least 3, meaningfully different (different outcome for the world or a character, not just a different last paragraph). Define the exact conditions for each. One is the "fullest" ending and takes the most skill or attention to reach.
3. **Cast.** 4 to 8 named characters. For each: what they want, what they are hiding, how they speak (rhythm, vocabulary, habits), and one sample line. Test: if you cover the names, can you still tell who is speaking?
4. **World.** 10 to 20 distinct locations or scene groups, with how they connect.
5. **Items, clues and puzzles.** For each puzzle: the solution, where the player can find at least two in-world clues, and proof that everything needed is obtainable. No pixel-hunting, no guessing the author's mind.
6. **Mechanic rules** with real numbers (health, costs, odds, timers, trust values). Define how the player learns the rules by doing, not by reading a manual.
7. **Act structure.** 3 to 5 acts with a clear turn at the midpoint and a low point before the climax. Mark where tension peaks and where the music should change.
8. **Carryover flags.** 5 to 12, each with a plain-language meaning, recorded at an ending.
9. **Length math.** Estimated words and minutes per act, adding up to the target.
10. **Data model.** All scenes, choices, conditions, items, flags and endings live as structured data in `story/`, separate from UI code, in a shape the `@taledrop/game-kit` validator can read.

Run the validator now, on the design-level data, and fix problems before writing prose.

## 3. Stage 3: Length and depth

- **First playthrough: about 75 to 120 minutes. Hard floor 60.**
- **At least 15,000 words** of authored story, **at least 50 scenes**, **at least 3 endings** that differ in substance.
- Roughly a third of the content should not be seen in any single playthrough, so replays reveal new things.
- Length must come from content, puzzles, exploration and consequence. Never from filler, grinding, repeated text, artificial waiting or real-time timers.
- Players must not be able to rush to an ending by clicking fast. Progress is gated by discovery and decisions, not clocks.
- The validator computes reading time for the shortest path to any ending. That must be at least 25 minutes, and the real play time should be well above it because of puzzles and mechanics.

## 4. Stage 4: Writing

**Voice and craft**
- Choose a point of view and tense (second person present is the default for adventures) and hold it.
- Concrete sensory detail over abstraction. Name the exact object, the exact smell, the exact brand of cigarette.
- Subtext. People rarely say what they mean. Let characters dodge, joke, deflect.
- Vary sentence length and rhythm on purpose. Short sentences for impact only when earned.
- Restraint with adjectives and adverbs. Prefer a strong noun and verb.
- Humor is welcome when it fits the world.
- Every scene must **change something**: information, a relationship, a resource, the player's position. A scene that changes nothing gets cut.
- Short paragraphs for mobile: usually 2 to 4 sentences, rarely more than 90 words.
- The opening must hook within three paragraphs and teach the controls through play, not a tutorial block.

**Choices**
- Written in the character's voice, describing intent rather than labeling "good / evil / neutral".
- Avoid the predictable triple of kind, cruel, sensible.
- Consequences should be real. Some immediate, some delayed and visible later. Avoid fake dilemmas where one option is obviously right.
- Reference earlier choices later in specific ways (a character remembers what you said, an item you skipped is missed).

**Banned or heavily restricted** (these are the fingerprints of lazy generated fiction)
- Stock names: Elara, Kael, Lyra, Aria, Thorne, Elias, Seraphina, Lila, Finn, Aiden, Sarah Chen, Marcus. Also stock places: Eldoria, Willowbrook, Ravenwood, Silverbrook, Whispering anything, Shadowfen. Invent names that fit the setting's culture and language.
- Stock phrases: "a shiver ran down your spine", "little did you know", "the air was thick with", "tapestry", "testament to", "couldn't help but", "heart pounded in your chest", "ancient evil", "in the heart of", "a mix of X and Y", "the weight of", "a symphony of", "dance of light and shadow".
- Patterns: ending paragraphs on a tidy aphorism; the "not X, but Y" construction used repeatedly; lists of exactly three used as a tic; overuse of em dashes; every NPC being wise, cryptic or mysterious; characters who announce their feelings in full sentences; scenes that end on a rhetorical question; villains who explain the plan.

**Self-edit pass, after drafting each act**
1. Reread as a skeptical editor. Cut roughly 10% (padding, restated points).
2. Replace every generic noun with a specific one.
3. Search the act for everything on the banned list and rewrite those lines.
4. Check continuity: names, timeline, item names, who knows what.
5. Read dialogue aloud in your head. Would a person say this?

## 5. Stage 5: Mechanics

- The primary mechanic must be enjoyable on its own, not a coat of paint over choosing buttons.
- Rules are data. Numbers are tuned and tested, not guessed. Where there is combat or resource play, write a simulation or test that checks the game is neither trivial nor impossible.
- Teach by doing: the first encounter with a mechanic is a safe one.
- Failure is interesting, not punishing. No sudden death without a checkpoint. Autosave every scene, and offer "retry from last checkpoint" where failure can end a run.
- A journal or notes panel helps the player remember clues, items and goals. Design it to fit the game's UI concept.
- A hint system is welcome if it does not spoil.

## 6. Stage 6: Music and sound

All audio is generated in code with the Web Audio API through `@taledrop/audio`. No audio files.

- **At least three clearly different moods** (for example calm exploration, tension, climax or conflict), plus music for each ending family.
- **Real musical design.** Decide key and mode, tempo, and a small set of motifs. Give important characters or places their own recurring motif. Do not generate random notes.
- **High-intensity cue.** If the story has a battle, chase or confrontation, its music must be obviously different: faster tempo, a driving rhythm, a different harmonic color. Fade it in on the right beat and resolve it on the way out.
- **Layered stems** (pad, bass, lead, percussion) that bring layers in and out with game state, so the music reacts instead of looping flatly.
- **Transitions** crossfade on bar boundaries, never cut abruptly.
- **Sound effects** for key interactions: choice press, item found, discovery, damage, success, failure. Subtle.
- **Behavior.** Audio starts only after the first user gesture. Visible mute and volume control, saved between sessions. Pauses when the tab is hidden. Master limiter on, no clipping, default volume modest. Efficient scheduling so it does not drain a phone battery.
- Include a debug page (`?debug=audio`) that lets you audition every track and effect, and use it.

## 7. Stage 7: UI and visual identity

Each game has its own design language. Write a short **Design Direction** in `DESIGN.md` before building:

- **Concept metaphor:** what is the interface? A ship's log, a case file, a radio operator's desk, a field notebook, a station departure board, a ledger. The metaphor should shape layout and interaction, not just colors.
- **Typography:** a deliberate pairing (display plus text, optional mono), real fonts, self-hosted, with sizing and spacing set as tokens.
- **Palette:** 5 to 7 tokens, checked for contrast.
- **Layout paradigm:** different from the other games. Not always "column of text with buttons under it".
- **Motion language:** how text appears, how scenes transition, what animates and what stays still. Purposeful, never decorative noise.
- **Iconography and texture:** custom SVG icons, no emoji as icons. Texture (grain, paper, scanlines) only where it supports the concept.

**Minimal, but finished.** Minimal means restrained, not empty. Design every state: title screen, loading, main play, inventory or journal, settings, pause, game over or retry, each ending, credits, error.

**Anti-generic test.** Remove the title and logo from a screenshot. Could it be mistaken for a template or a typical AI-generated app? If yes, redesign. Avoid: purple-to-blue gradients, frosted glass cards, default blue pill buttons, a centered card on a blank background, Inter or system font alone, emoji icons, identical 8px rounded rectangles everywhere, sparkle motifs, dark mode with neon-for-no-reason.

**Usability and accessibility**
- Design for 390px wide first, then scale up to desktop.
- Choices are buttons with real tactile feedback (press, hover and focus states). Number keys select choices on desktop.
- Touch targets at least 44px. Body text at least 17px. Reading width about 55 to 70 characters.
- Settings: text size, text speed (including instant), sound.
- Keyboard navigable with visible focus, new story text announced through an `aria-live` region, `prefers-reduced-motion` respected, contrast at WCAG AA or better.
- A tasteful link back to the Tale Drop library.

## 8. Stage 8: Saves and carryover

- Use `@taledrop/save`. Autosave every scene. Save data is versioned and migrates or resets cleanly, never crashes.
- Define 5 to 12 carryover flags (named descriptively, documented in `game.json`) and write them to `taledrop:carryover` when an ending is reached.
- **If this game is a sequel:** read the parent's flags, let them change the story in visible ways (alive or dead, trusted or betrayed, item in hand), and always define a default canon so the game plays fine with no data. Acknowledge the player's earlier ending naturally in the story, and consider a short "previously" moment built from their flags.

## 9. Stage 9: QA and ship checklist

All of these must pass before the game is registered:

- [ ] `pnpm --filter <game> validate` passes: every ending reachable, no dead ends, no softlocks, every puzzle solvable, every referenced scene, item and flag exists.
- [ ] Shortest-path reading time is at least 25 minutes; word count and scene count meet section 3.
- [ ] Simulations or tests confirm mechanics are balanced (neither trivial nor impossible).
- [ ] A scripted playthrough reaches each ending from a fresh save.
- [ ] Build passes. No console errors or warnings in a real browser.
- [ ] Tested at 390px and 1280px, screenshots reviewed by you, every state checked.
- [ ] Audio: no clipping, moods clearly distinct, mute works, nothing plays before a gesture.
- [ ] Reload mid-game resumes correctly. Old save versions do not crash.
- [ ] Accessibility checks (focus, aria-live, contrast, reduced motion).
- [ ] Final editorial pass: banned list search, continuity, typos, consistent names.
- [ ] `game.json` complete and accurate, game appears correctly in the shell registry and library, and plays from the built site at `<BASE_PATH>/play/<slug>/`, including with `BASE_PATH=/tale-drop`.
- [ ] No hard-coded absolute asset or link paths; everything resolves correctly under a sub-path base.
- [ ] No placeholder text, no `TODO`, no dead links.

If any item fails, fix it. Do not ship with a known failure and a note.

## 10. Output contract

Each game commits: `game.json`, `BRIEF.md`, `DESIGN.md`, `story/`, `src/`, `tests/`, and the built output goes through the normal build. When the game is done, summarize in a few lines: premise, mechanic, length, endings, carryover flags, and anything the owner should judge personally.
