<script lang="ts">
  import { onMount } from 'svelte';
  import { asset } from '$app/paths';
  import { readProgress } from '#lib/progress';
  import type { GameEntry } from '#lib/registry';
  import Icon from './Icon.svelte';

  let { game, variant = 'pill' }: { game: GameEntry; variant?: 'pill' | 'big' | 'round' } = $props();
  let started = $state(false);
  onMount(() => {
    started = readProgress(game.slug).started;
  });
  // Games are separate static apps copied into static/play/<slug>/, so the link is
  // a static-asset URL (base path included) and a normal page navigation.
  const href = $derived(asset(`play/${game.slug}/` as Parameters<typeof asset>[0]));
  const label = $derived(started ? 'Continue' : 'Play');
</script>

{#if variant === 'round'}
  <a class="round" {href} data-sveltekit-reload aria-label="{label} {game.title}"><Icon name="play" size={16} /></a>
{:else}
  <a class={variant} {href} data-sveltekit-reload>
    <Icon name="play" size={variant === 'big' ? 16 : 14} />
    <span>{label}{variant === 'big' ? '' : ''}</span>
  </a>
{/if}

<style>
  a {
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    transition: background 150ms ease, transform 120ms ease, border-color 150ms ease;
  }
  a:active {
    transform: scale(0.97);
  }
  .pill {
    min-height: 44px;
    padding: 0 1.05rem 0 0.9rem;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    background: var(--card);
    font-size: 0.95rem;
    font-weight: 500;
  }
  .pill:hover {
    border-color: var(--ink);
  }
  .big {
    min-height: 52px;
    padding: 0 1.8rem 0 1.5rem;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    font-size: 1rem;
    font-weight: 500;
  }
  .big:hover {
    background: var(--ink-hover);
  }
  .round {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    background: var(--panel);
  }
  .round:hover {
    background: var(--panel-hover);
  }
</style>
