<script lang="ts">
  import { onMount } from 'svelte';
  import { asset } from '$app/paths';
  import { readProgress } from '#lib/progress';
  import type { GameEntry } from '#lib/registry';

  let { game }: { game: GameEntry } = $props();
  let started = $state(false);
  onMount(() => {
    started = readProgress(game.slug).started;
  });
  // Games are separate static apps copied into static/play/<slug>/, so the link is
  // a static-asset URL (base path included) and a normal page navigation.
  const href = $derived(asset(`play/${game.slug}/` as Parameters<typeof asset>[0]));
</script>

<a class="play" {href} data-sveltekit-reload>
  <span>{started ? 'Continue' : 'Play'}</span>
  <svg viewBox="0 0 24 12" aria-hidden="true"><path d="M0 6h21M16 1l5 5-5 5" /></svg>
</a>

<style>
  .play {
    display: inline-flex;
    align-items: center;
    gap: 0.9rem;
    min-height: 48px;
    padding: 0 1.3rem 0 1.4rem;
    background: var(--ink);
    color: var(--paper);
    font-family: var(--mono);
    font-size: 0.9rem;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    text-decoration: none;
    border: 1px solid var(--ink);
    box-shadow: 4px 4px 0 var(--accent);
    transition:
      transform 120ms ease,
      box-shadow 120ms ease;
  }
  .play:hover {
    transform: translate(-1px, -1px);
    box-shadow: 5px 5px 0 var(--accent);
  }
  .play:active {
    transform: translate(3px, 3px);
    box-shadow: 1px 1px 0 var(--accent);
  }
  svg {
    width: 1.5rem;
    height: 0.75rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
  }
</style>
