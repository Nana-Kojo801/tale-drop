import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Served from <BASE_PATH>/play/001-lantern-hour/ on the site. BASE_PATH is "/<repo>" on a
// GitHub Pages project site and empty on a domain root.
const basePath = (process.env.BASE_PATH ?? '').trim().replace(/^\/+|\/+$/g, '');
const base = `${basePath ? '/' + basePath : ''}/play/001-lantern-hour/`;

export default defineConfig({
  base,
  plugins: [svelte()],
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
