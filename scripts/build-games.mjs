#!/usr/bin/env node
// Validates and builds every game, then copies each build into
// apps/shell/static/play/<slug>/ so the shell can link to it.
//   --skip-validate   build without running each game's validate script
//   --only <slug>     build one game
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const gamesDir = join(root, 'games');
const playDir = join(root, 'apps/shell/static/play');
const args = process.argv.slice(2);
const skipValidate = args.includes('--skip-validate');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;

const base = (process.env.BASE_PATH ?? '').trim().replace(/^\/+|\/+$/g, '');
console.log(`BASE_PATH: ${base ? '/' + base : '(site root)'}`);

const run = (cmd, cmdArgs, cwd) => {
  const r = spawnSync(cmd, cmdArgs, { cwd, stdio: 'inherit', env: process.env });
  if (r.status !== 0) {
    console.error(`\n✗ ${cmd} ${cmdArgs.join(' ')} failed in ${cwd.replace(root + '/', '')}`);
    process.exit(r.status ?? 1);
  }
};

if (!only) rmSync(playDir, { recursive: true, force: true });
mkdirSync(playDir, { recursive: true });

const folders = existsSync(gamesDir)
  ? readdirSync(gamesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
  : [];

let built = 0;
for (const slug of folders) {
  if (only && slug !== only) continue;
  const dir = join(gamesDir, slug);
  const manifestPath = join(dir, 'game.json');
  if (!existsSync(join(dir, 'package.json')) || !existsSync(manifestPath)) continue;
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.draft === true) {
    console.log(`- ${slug}: draft, skipped`);
    continue;
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (!skipValidate && pkg.scripts?.validate) {
    console.log(`\n▸ validating ${slug}`);
    run('pnpm', ['run', 'validate'], dir);
  }
  console.log(`\n▸ building ${slug}`);
  run('pnpm', ['run', 'build'], dir);
  const dist = join(dir, 'dist');
  if (!existsSync(join(dist, 'index.html'))) {
    console.error(`✗ ${slug}: build produced no dist/index.html`);
    process.exit(1);
  }
  const target = join(playDir, slug);
  rmSync(target, { recursive: true, force: true });
  cpSync(dist, target, { recursive: true });
  built++;
  console.log(`✓ ${slug} -> apps/shell/static/play/${slug}/`);
}
console.log(`\nGames built: ${built}`);
