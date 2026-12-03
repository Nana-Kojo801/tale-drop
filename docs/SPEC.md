# Tale Drop: Product and Technical Spec

Version 1.0. This is the source of truth for the build. If something here conflicts with a later instruction from the owner, the owner wins and this file gets updated.

---

## 1. What Tale Drop is

Tale Drop is a public website that releases one new, complete text adventure game every week. Each game is a small standalone piece with its own story, its own mechanics, its own interface design and its own generated music. The website is the shelf: it shows the newest drop, a countdown to the next one, and a library of every past game.

The idea is a modern take on the old text adventures. Still mostly words, still minimal on graphics, but with buttons instead of typed commands, a crafted interface, and music. Nobody should have to guess the right verb.

Players' progress is stored in their own browser. There are no accounts in v1.

## 2. Principles

1. **Every game is a real release.** Games are not demos or templates. A stranger should be able to play one for over an hour and want to tell someone about it.
2. **Every game is different.** Different code structure where needed, different UI, different layout, different mechanics, different story world. The shell never forces a shared look onto a game.
3. **Story and rules are data.** Scenes, choices, items, flags and endings live in structured data files, separate from UI code. That lets a validator prove each game is winnable and has no dead ends.
4. **Local first.** Save data lives in localStorage or IndexedDB. No backend in v1.
5. **Not generic.** The shell and every game should look like a person with taste designed them. No template look, no default AI-app aesthetic.
6. **Quality gates before shipping.** A game is not released until it passes the validator and the checklist in the Game Standard.

## 3. Scope

**In v1**
- Public site: home page, countdown, game library, per-game page.
- A shared set of small logic-only packages (saving, audio engine, story validation).
- A game scaffold command.
- Game 001, built to full release quality.
- Deployment on GitHub Pages from a single public GitHub repo, through a GitHub Actions workflow.

**Out of v1 (later)**
- Sign-in and cloud saves.
- Comments, ratings, leaderboards.
- Automated weekly generation (the Game Standard is written so this can be added later).
- Player-submitted games.

## 4. Stack

| Part | Choice |
|---|---|
| Monorepo | pnpm workspaces, with Turborepo optional for caching |
| Shell | SvelteKit with `adapter-static`, TypeScript |
| Games | Each game is its own Vite + Svelte + TypeScript package (a game may use something else if it truly needs to, but the default is Svelte) |
| Styling | Plain CSS with custom properties, scoped Svelte styles. Tailwind is allowed in the shell only if it does not make it look generic. Games choose their own approach |
| Audio | Web Audio API, all sound generated in code, no audio files |
| Storage | localStorage for small saves, IndexedDB if a game's state outgrows it |
| Hosting | GitHub Pages (static output, deployed by a GitHub Actions workflow) |
| Fonts | Self-hosted through Fontsource or equivalent, chosen per game |

## 5. Repository layout

```
tale-drop/
  .github/
    workflows/
      deploy.yml               builds and deploys to GitHub Pages
  package.json                 root scripts, "packageManager" field set for pnpm
  pnpm-workspace.yaml
  turbo.json                   optional
  config/
    schedule.json              next drop date and cadence
  apps/
    shell/                     SvelteKit site
  packages/
    save/                      @taledrop/save   (logic only)
    audio/                     @taledrop/audio  (logic only)
    game-kit/                  @taledrop/game-kit (types, seeded RNG, story validator)
  games/
    001-<slug>/                one folder per game
      game.json                manifest
      BRIEF.md
      DESIGN.md
      src/
      story/                   story data, separate from UI
      tests/
  scripts/
    new-game.mjs               scaffolds a game folder
    build-games.mjs            builds every game and copies output into the shell
    build-registry.mjs         reads all game.json files into one registry
  docs/
    SPEC.md                    this file
    GAME_STANDARD.md           the quality standard and generation prompt for every game
```

**Rule for shared packages:** they contain logic only. They never ship UI components, CSS or fonts. This is how each game stays visually unique.

## 6. The shell (public site)

### Pages
- **Home.** Hero with the newest drop's cover, the countdown to the next drop, and up to three featured games.
- **Library** at `/library`. Every game, newest first.
- **Game page** at `/games/<slug>`. Title, tagline, genre, estimated playtime, cover, a Play button (or Continue if a save exists), and if the player has finished it, the ending they got.
- **About.** Short: what Tale Drop is, how saves work (in your browser only), how often games drop.

### Countdown
Reads `config/schedule.json`:

```json
{
  "nextDropAt": null,
  "cadence": "weekly",
  "next": null
}
```

- If `nextDropAt` is an ISO date, show a live countdown to it.
- If it is `null`, show a calm "Being written" state. No fake timers.
- `next` is optional: `{ "title": "…", "teaser": "…" }` shows the upcoming game's name beside the countdown. `null` shows "Title under wraps".
- The site is static, so the date is baked in at build time. Changing it means committing and pushing, which redeploys automatically. The countdown itself ticks in the browser.
- The weekly schedule is paused until the owner has judged Game 001 to be good enough. So `null` is the default at launch.

### Library
A grid or list of every game from the registry, newest first, each with its number, title, tagline, genre, playtime and a cover: the game's own `cover.svg` if it ships one (copied by the registry build), otherwise one generated from SVG (no stock images). Show a small badge for games the visitor has started or finished, read from local save data.

### Design direction for the shell
Set by the owner's mockup (December 2026), which replaces the earlier "reading room" direction. Monochrome, light by default with a dark theme behind a round moon/sun toggle. A black rounded-square `>_` mark beside a monospace "Tale Drop" wordmark. Hero: "Text Adventures. Like *Never* Before." in bold monospace with "Never" in italic, a short line of grey body text, a black pill "Browse Adventures →" and a large rounded illustration on the right (the latest game's cover). Below it a rounded grey countdown panel: hourglass icon, "NEXT ADVENTURE IN", DD : HH : MM : SS with small labels, a vertical divider, then a sparkle icon with the next title and teaser. Then "Featured Adventures" with a hairline rule and "View all →", and cards with a grayscale thumbnail, title, tagline and a "▶ Play" pill. On phones everything stacks: countdown and teaser become two separate rounded cards and game cards become rows with a round play button. Monospace (JetBrains Mono) for display and labels, Inter for body text. No colour accent in the shell; the games bring the colour.

### Behavior
- Mobile first (design at 390px wide), fully usable on desktop.
- No accounts and no tracking. If analytics are wanted later, use a privacy-friendly script that works on a static site.
- Keyboard accessible, visible focus states, respects `prefers-reduced-motion`.

## 7. Game contract

Every game must provide:

**`game.json` manifest**
```json
{
  "slug": "000-example",
  "number": 0,
  "title": "Example",
  "tagline": "One line that sells it.",
  "genre": "mystery",
  "primaryMechanic": "deduction board",
  "secondaryMechanic": null,
  "tone": "dry, tense",
  "uiConcept": "a case file on a desk",
  "estimatedMinutes": 90,
  "endings": ["ending_a", "ending_b", "ending_c"],
  "releasedAt": "2026-01-01",
  "sequelOf": null,
  "readsCarryoverFrom": [],
  "carryoverFlags": {
    "flag_name": "Plain-language meaning, so a sequel author knows what it records."
  },
  "accent": "#hex"
}
```

**Build output.** `pnpm --filter <game> build` produces static files that work when served from `<BASE_PATH>/play/<slug>/`. `BASE_PATH` is an environment variable: `/<repo-name>` when the site is a GitHub Pages project site (`name.github.io/tale-drop`), and empty when it is served from a domain root (a `name.github.io` user site or a custom domain). Set the Vite `base` from it. Never hard-code absolute paths like `/play/...` or `/fonts/...`; always build URLs from the base.

**How games reach the shell.** `scripts/build-games.mjs` builds each game and copies its output into `apps/shell/static/play/<slug>/`. The shell links to `<BASE_PATH>/play/<slug>/` with a normal page navigation. This keeps CSS, JS and design completely isolated per game.

**Back link.** Every game includes a small, tasteful way back to the Tale Drop library, styled to fit that game.

**Scripts every game exposes:** `dev`, `build`, `validate` (runs the story validator and any game tests).

## 8. Saving and carryover

### Per-game saves (`@taledrop/save`)
- Key format: `taledrop:<slug>:save`.
- Autosave on every scene change.
- Every save has a `version` number. If a game update changes the save shape, the game migrates the old save or cleanly offers a new game. Never crash on old data.
- One autosave slot is enough. "New game" asks for confirmation.
- Optional later: copy/paste save code to move a save between devices.

### Carryover between games
Key: `taledrop:carryover`.

```json
{
  "version": 1,
  "games": {
    "001-slug": {
      "completedAt": "2026-01-08T12:00:00Z",
      "ending": "ending_id",
      "playMinutes": 94,
      "flags": { "flag_name": true }
    }
  }
}
```

Rules:
- Written when the player reaches an ending.
- Each game defines **5 to 12 flags**, each documented in `game.json` with a plain-language meaning.
- A sequel reads the parent game's flags and lets them change the story: who is alive, which faction is friendly, what item the player has.
- A sequel must **also work with no carryover data** by using a default canon, so new players can start anywhere. When it does use real data, the story should acknowledge it naturally.
- The shell reads this key only to show badges and the "your ending" line.

## 9. Audio (`@taledrop/audio`)

A small engine, logic only:
- Lookahead scheduler for musical timing.
- Basic synth voices (oscillators with envelopes and filters), noise percussion, generated reverb.
- Layered stems per track (for example pad, bass, lead, percussion) that can fade in and out by game state.
- Crossfading on bar boundaries.
- A master compressor/limiter to prevent clipping.
- Volume and mute persisted, a visible mute control in every game.
- Starts only after the first user gesture. Pauses when the tab is hidden.

Each game composes its own music with this engine. The engine does not decide what the music sounds like.

## 10. Game quality bar (summary)

The full standard is in `docs/GAME_STANDARD.md`. The headlines:

- **Length.** First playthrough should take roughly 75 to 120 minutes, never under 60. At least 15,000 words of authored story and 50 scenes. At least 3 endings that differ in substance. Length comes from content, puzzles and exploration, never from grind or waiting.
- **Writing.** Specific, voiced, restrained. A banned list of stock names, phrases and patterns. A self-edit pass on every act.
- **Mechanics.** At least one primary mechanic that is genuinely different from recent games. Rules are data, numbers are tuned, failure is interesting rather than punishing.
- **Music.** At least three clearly different moods, with a distinct high-intensity cue (battle, chase or confrontation) where the story has one. Real musical design: key, tempo, motifs.
- **UI.** A unique design language per game: its own metaphor, type, palette, layout, motion. Minimal but finished, with every state designed. Mobile first. Accessible.
- **Validation.** Automated checks that every ending is reachable, there are no dead ends or softlocks, and every puzzle is solvable.

## 11. Deployment (GitHub Pages)

- **Host.** GitHub Pages, deployed by GitHub Actions. In the repo settings, Pages source is set to "GitHub Actions". The repo is public (required for Pages on the free plan).
- **Workflow** `.github/workflows/deploy.yml`, on push to `main` and on manual dispatch: check out, set up pnpm and Node with dependency caching, `pnpm install --frozen-lockfile`, `pnpm build` with `BASE_PATH` set, upload `apps/shell/build` with `actions/upload-pages-artifact`, deploy with `actions/deploy-pages`. Permissions `contents: read`, `pages: write`, `id-token: write`. A `pages` concurrency group so deploys do not overlap. Use the current major versions of the official actions, and set `packageManager` in the root `package.json` so the pnpm version is pinned.
- **BASE_PATH.** The workflow sets it to `/<repo-name>` by default (project site). For a `name.github.io` repo or a custom domain, change that one line to an empty value.
- **Static-site rules for Pages.**
  - SvelteKit with `adapter-static`, `fallback: '404.html'`, every page prerendered.
  - `trailingSlash: 'always'`, so `/games/foo/` becomes `games/foo/index.html` and loads without server rewrites.
  - `kit.paths.base` read from `BASE_PATH`.
  - An empty `apps/shell/static/.nojekyll` so Pages serves every file as-is. Add `static/CNAME` only if a custom domain is used.
- **No hard-coded absolute paths.** The shell builds links with SvelteKit's `base`. Games use `import.meta.env.BASE_URL`. The link from a game back to the library is derived from the game's base, never typed by hand.
- **Same origin.** The shell and every game share one origin, which is what lets the shell read `taledrop:carryover`. All keys are prefixed `taledrop:` so they never collide with other projects on the same `name.github.io` origin.
- **Limits.** A published Pages site should stay under about 1 GB, with a soft bandwidth cap of about 100 GB per month. Plenty for text games, especially since audio is generated in code and there are no audio files.
- **Not available on Pages:** server code, custom response headers, server-side redirects. Nothing in this spec needs them.

## 12. Weekly pipeline (future, not built in v1)

When the owner decides to start the weekly schedule:
1. A scheduled run reads `docs/GAME_STANDARD.md` and all existing manifests.
2. It writes `BRIEF.md`, then `DESIGN.md`, then runs the validator on the story data.
3. It builds the game, runs QA, registers it, and opens a pull request.
4. The owner reviews and merges. The merge to `main` triggers the GitHub Actions deploy, and `nextDropAt` is updated.

Keep a human review step at the start. Automate further only once the quality is consistently good.

## 13. Milestones and definition of done

**M1: Foundation.** Monorepo, shell, three shared packages, scaffold script, registry build, deploy config. `pnpm build` passes from a clean clone.

**M2: Game 001.** Built to the full Game Standard. Treated as a real weekly release.

**M3: Launch check.** Deployed on GitHub Pages at the real URL, tested on a real phone and on desktop, saves survive a refresh, audio works after first tap.

**Done means:**
- The site builds and deploys.
- Game 001 passes its validator and the full ship checklist.
- No placeholder text, no TODOs, no dead links, no console errors.
- The owner can play Game 001 start to finish and reach each ending.

## 14. Defaults chosen (change if you disagree)

- Svelte for the shell and for games by default.
- Games are separate static apps, not components inside the shell.
- Countdown is manual (`nextDropAt`) until the schedule is switched on.
- Hosted as a GitHub Pages project site, with `BASE_PATH` set to `/<repo-name>` by the workflow.
- One autosave slot per game.
- General-audience content: no real people, no existing copyrighted characters or settings.
