import data from './generated/registry.json';

export interface GameEntry {
  slug: string;
  number: number;
  title: string;
  tagline: string;
  genre: string;
  primaryMechanic: string;
  secondaryMechanic: string | null;
  tone: string;
  uiConcept: string;
  estimatedMinutes: number;
  endings: string[];
  endingTitles: Record<string, string>;
  releasedAt: string;
  sequelOf: string | null;
  readsCarryoverFrom: string[];
  carryoverFlags: Record<string, string>;
  accent: string;
  cover: { motif?: CoverMotif } | null;
  /** Path under static/ of the game's own cover illustration, if it ships one. */
  coverImage: string | null;
}

export type CoverMotif = 'rings' | 'tide' | 'grid' | 'bands' | 'stars';

/** Newest first. */
export const games: GameEntry[] = (data as { games: GameEntry[] }).games;

export const latest: GameEntry | null = games[0] ?? null;

export function getGame(slug: string): GameEntry | undefined {
  return games.find((g) => g.slug === slug);
}

export function pad(n: number): string {
  return String(n).padStart(3, '0');
}

export function endingTitle(game: GameEntry, id: string): string {
  return game.endingTitles[id] ?? id.replace(/^ending_/, '').replace(/[_-]+/g, ' ');
}

export function formatRelease(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : ''));
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
