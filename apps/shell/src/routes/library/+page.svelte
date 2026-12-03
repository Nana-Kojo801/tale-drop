<script lang="ts">
  import GameCard from '#lib/components/GameCard.svelte';
  import { games } from '#lib/registry';
</script>

<svelte:head>
  <title>Library · Tale Drop</title>
  <meta name="description" content="Every Tale Drop adventure so far, newest first." />
</svelte:head>

<section class="lib" aria-labelledby="lib-title">
  <h1 id="lib-title">Library</h1>
  <p class="lede">{games.length} {games.length === 1 ? 'adventure' : 'adventures'} so far, newest first. Your progress is saved in this browser.</p>
  {#if games.length}
    <div class="grid">
      {#each games as game (game.slug)}
        <GameCard {game} />
      {/each}
    </div>
  {:else}
    <p class="lede">The first one is still being written.</p>
  {/if}
</section>

<style>
  .lib {
    padding: 2.2rem 0 1rem;
  }
  h1 {
    font-family: var(--mono);
    font-size: clamp(2rem, 7vw, 2.8rem);
    letter-spacing: -0.03em;
    margin: 0 0 0.5rem;
  }
  .lede {
    color: var(--muted);
    margin: 0 0 1.6rem;
  }
  .grid {
    display: grid;
    gap: 0.9rem;
  }
  @media (min-width: 900px) {
    .grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 1.4rem;
    }
  }
</style>
