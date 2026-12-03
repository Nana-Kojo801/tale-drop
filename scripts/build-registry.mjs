#!/usr/bin/env node
// Reads every games/*/game.json into one registry the shell imports at build time.
// Fails loudly on a malformed manifest so a broken game never reaches the site.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const gamesDir = join(root, 'games');
const outFile = join(root, 'apps/shell/src/lib/generated/registry.json');
const coversDir = join(root, 'apps/shell/static/covers');

const REQUIRED = {
  slug: 'string',
  number: 'number',
  title: 'string',
  tagline: 'string',
  genre: 'string',
  primaryMechanic: 'string',
  tone: 'string',
  uiConcept: 'string',
  estimatedMinutes: 'number',
  endings: 'array',
  releasedAt: 'string',
  readsCarryoverFrom: 'array',
  carryoverFlags: 'object',
  accent: 'string',
};

const problems = [];
const games = [];
const folders = existsSync(gamesDir)
  ? readdirSync(gamesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : [];

for (const folder of folders.sort()) {
  const file = join(gamesDir, folder, 'game.json');
  if (!existsSync(file)) {
    problems.push(`${folder}: missing game.json`);
    continue;
  }
  let m;
  try {
    m = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${folder}/game.json: ${e.message}`);
    continue;
  }
  if (m.draft === true) continue;
  for (const [k, type] of Object.entries(REQUIRED)) {
    const v = m[k];
    const ok = type === 'array' ? Array.isArray(v) : type === 'object' ? v && typeof v === 'object' && !Array.isArray(v) : typeof v === type;
    if (!ok) problems.push(`${folder}/game.json: "${k}" must be ${type}`);
  }
  if (m.slug !== folder) problems.push(`${folder}/game.json: slug "${m.slug}" must match the folder name`);
  if (!/^#[0-9a-f]{6}$/i.test(m.accent ?? '')) problems.push(`${folder}/game.json: accent must be a #rrggbb colour`);
  if (Number.isNaN(Date.parse(m.releasedAt))) problems.push(`${folder}/game.json: releasedAt must be a date`);
  const flagCount = Object.keys(m.carryoverFlags ?? {}).length;
  if (flagCount < 5 || flagCount > 12) problems.push(`${folder}/game.json: carryoverFlags must define 5 to 12 flags (has ${flagCount})`);
  if ((m.endings ?? []).length < 3) problems.push(`${folder}/game.json: at least 3 endings`);
  games.push({
    slug: m.slug,
    number: m.number,
    title: m.title,
    tagline: m.tagline,
    genre: m.genre,
    primaryMechanic: m.primaryMechanic,
    secondaryMechanic: m.secondaryMechanic ?? null,
    tone: m.tone,
    uiConcept: m.uiConcept,
    estimatedMinutes: m.estimatedMinutes,
    endings: m.endings,
    endingTitles: m.endingTitles ?? {},
    releasedAt: m.releasedAt,
    sequelOf: m.sequelOf ?? null,
    readsCarryoverFrom: m.readsCarryoverFrom,
    carryoverFlags: m.carryoverFlags,
    accent: m.accent,
    cover: m.cover ?? null,
    // A game may ship its own cover illustration as games/<slug>/cover.svg.
    coverImage: existsSync(join(gamesDir, folder, 'cover.svg')) ? `covers/${m.slug}.svg` : null,
  });
}

const numbers = new Set();
for (const g of games) {
  if (numbers.has(g.number)) problems.push(`Two games share number ${g.number}`);
  numbers.add(g.number);
}

if (problems.length) {
  console.error('Registry build failed:\n  ' + problems.join('\n  '));
  process.exit(1);
}

games.sort((a, b) => b.number - a.number);
rmSync(coversDir, { recursive: true, force: true });
mkdirSync(coversDir, { recursive: true });
for (const g of games) {
  if (g.coverImage) copyFileSync(join(gamesDir, g.slug, 'cover.svg'), join(coversDir, `${g.slug}.svg`));
}
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify({ games }, null, 2) + '\n');
console.log(`Registry: ${games.length} game(s) -> ${outFile.replace(root + '/', '')}`);
