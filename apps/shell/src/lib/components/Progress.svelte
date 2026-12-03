<script lang="ts">
  import { onMount } from 'svelte';
  import { readProgress, type Progress } from '#lib/progress';
  import { endingTitle, type GameEntry } from '#lib/registry';
  import Icon from './Icon.svelte';

  let { game, long = false }: { game: GameEntry; long?: boolean } = $props();
  let p = $state<Progress | null>(null);
  onMount(() => {
    p = readProgress(game.slug);
  });
</script>

{#if p?.finished}
  <span class="badge done">
    <Icon name="check" size={13} />
    {#if long}Finished · your ending: <strong>{endingTitle(game, p.finished.ending)}</strong>{:else}Finished{/if}
  </span>
{:else if p?.started}
  <span class="badge"><span class="dot" aria-hidden="true"></span>In progress</span>
{/if}

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: var(--mono);
    font-size: 0.75rem;
    color: var(--muted);
  }
  .done {
    color: var(--ink);
  }
  strong {
    font-weight: 600;
  }
  .dot {
    width: 0.45rem;
    height: 0.45rem;
    border-radius: 50%;
    background: currentColor;
  }
</style>
