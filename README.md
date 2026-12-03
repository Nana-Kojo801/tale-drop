# Tale Drop

A shelf that receives one new, complete text adventure every week. Each game has its own story, mechanics, interface and generated music. Everything runs in the browser; saves stay in the player's browser.

The full spec is in [`docs/SPEC.md`](docs/SPEC.md). Every game is built to [`docs/GAME_STANDARD.md`](docs/GAME_STANDARD.md). Choices the spec left open are in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Run it

Needs Node 22.17+ and pnpm (`corepack enable` picks up the pinned version).

```sh
pnpm install
pnpm build                      # validate + build games, build registry, build the shell
pnpm preview                    # serve apps/shell/build at http://localhost:4173/
```

Work on the shell: `pnpm dev`. Work on a game: `pnpm --filter @taledrop/game-001-lantern-hour dev`.

To test the GitHub Pages project-site layout locally:

```sh
BASE_PATH=/tale-drop pnpm build
node scripts/serve.mjs --base /tale-drop     # http://localhost:4173/tale-drop/
node scripts/check-links.mjs http://localhost:4173/tale-drop/
node scripts/check-site.mjs http://localhost:4173/tale-drop/
# Play Game 001 to all four endings in a real browser (needs the server above):
node games/001-lantern-hour/e2e/playthrough.ts http://localhost:4173/tale-drop/play/001-lantern-hour/
```

## Layout

```
apps/shell           SvelteKit site (adapter-static): home, library, game pages, about
packages/save        @taledrop/save      versioned saves, migrations, carryover, settings
packages/audio       @taledrop/audio     Web Audio engine: scheduler, voices, stems, crossfades, limiter
packages/game-kit    @taledrop/game-kit  story types, .tale format, runtime, seeded RNG, validator
games/NNN-slug       one folder per game (game.json, BRIEF.md, DESIGN.md, story/, src/, tests/)
config/schedule.json next drop date (null = "being written")
scripts/             new-game, build-games, build-registry, serve, check-links, check-site
```

## Common tasks

- `pnpm new-game "name of game"` scaffolds `games/NNN-name-of-game/` as a draft.
- `pnpm validate` runs every game's story validator and tests.
- `pnpm test` runs the shared package tests.
- Set `config/schedule.json` `nextDropAt` to an ISO date to start the countdown. Pushing to `main` redeploys.

## Deploying

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**. The workflow sets `BASE_PATH` to `/<repository name>`; for a `<user>.github.io` repository or a custom domain, change that line to an empty value (and add `apps/shell/static/CNAME` for a custom domain).
