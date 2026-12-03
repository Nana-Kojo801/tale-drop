<script lang="ts">
  import { onMount } from 'svelte';
  import { readProgress, type Progress } from '#lib/progress';
  import { endingTitle, type GameEntry } from '#lib/registry';

  let { game, long = false }: { game: GameEntry; long?: boolean } = $props();
  let p = $state<Progress | null>(null);
  onMount(() => {
    p = readProgress(game.slug);
  });
</script>

{#if p?.finished}
  <span class="badge done">
    <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 5 9.5 10 3" /></svg>
    {#if long}Finished · your ending: <em>{endingTitle(game, p.finished.ending)}</em>{:else}Finished{/if}
  </span>
{:else if p?.started}
  <span class="badge">
    <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h6M6 3l3 3-3 3" /></svg>
    In progress
  </span>
{/if}

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-family: var(--mono);
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink);
    border: 1px solid currentColor;
    padding: 0.15rem 0.45rem;
  }
  .badge em {
    font-family: var(--serif);
    text-transform: none;
    letter-spacing: 0;
    font-size: 0.95rem;
  }
  .done {
    color: var(--accent-text);
  }
  svg {
    width: 0.7rem;
    height: 0.7rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
  }
</style>
