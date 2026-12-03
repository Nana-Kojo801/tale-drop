import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

/**
 * BASE_PATH is "/<repo-name>" for a GitHub Pages project site and empty for a
 * domain root. It must start with "/" and must not end with one.
 */
function basePath(): '' | `/${string}` {
  const raw = (process.env.BASE_PATH ?? '').trim();
  if (!raw || raw === '/') return '';
  const clean = '/' + raw.replace(/^\/+|\/+$/g, '');
  return clean as `/${string}`;
}

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: '404.html',
        strict: true,
      }),
      paths: {
        base: basePath(),
      },
      prerender: {
        entries: ['*'],
        // Games are plain static folders (static/play/<slug>/index.html). The
        // prerenderer doesn't resolve directory indexes for static files, so
        // accept those links when the game's index.html really exists, and fail
        // on every other broken link.
        handleHttpError: ({ path, status, message }) => {
          const m = /\/play\/([^/]+)\/$/.exec(path);
          const staticIndex = m && fileURLToPath(new URL(`./static/play/${m[1]}/index.html`, import.meta.url));
          if (status === 404 && staticIndex && existsSync(staticIndex)) return;
          throw new Error(message);
        },
        // With an empty shelf there are no game pages to render; that is fine.
        handleUnseenRoutes: 'warn',
      },
    }),
  ],
  server: {
    fs: {
      // config/schedule.json lives at the repo root
      allow: [fileURLToPath(new URL('../../config', import.meta.url))],
    },
  },
});
