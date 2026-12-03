import { error } from '@sveltejs/kit';
import { games, getGame } from '#lib/registry';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => games.map((g) => ({ slug: g.slug }));

export const load: PageLoad = ({ params }) => {
  const game = getGame(params.slug);
  if (!game) error(404, 'No game with that name is on the shelf.');
  return { game };
};
