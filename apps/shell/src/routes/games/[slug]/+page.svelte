<script lang="ts">
  import { resolve } from '$app/paths';
  import Cover from '#lib/components/Cover.svelte';
  import PlayLink from '#lib/components/PlayLink.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import { pad, formatRelease, getGame } from '#lib/registry';

  let { data } = $props();
  const game = $derived(data.game);
  const parent = $derived(game.sequelOf ? getGame(game.sequelOf) : undefined);
</script>

<svelte:head>
  <title>{game.title} · No. {pad(game.number)} · Tale Drop</title>
  <meta name="description" content={game.tagline} />
</svelte:head>

<article class="game" style="--game: {game.accent}">
  <a class="back" href={resolve('/')}>
    <svg viewBox="0 0 24 12" aria-hidden="true"><path d="M24 6H3M8 1 3 6l5 5" /></svg>
    The library
  </a>

  <div class="layout">
    <div class="cover"><Cover {game} size="lg" /></div>
    <div class="body">
      <p class="no">No. {pad(game.number)} · released {formatRelease(game.releasedAt)}</p>
      <h1>{game.title}</h1>
      <p class="tagline">{game.tagline}</p>

      <div class="actions">
        <PlayLink {game} />
        <Progress {game} long />
      </div>

      <dl class="card">
        <div><dt>Genre</dt><dd>{game.genre}</dd></div>
        <div><dt>Plays like</dt><dd>{game.primaryMechanic}{game.secondaryMechanic ? `, with ${game.secondaryMechanic}` : ''}</dd></div>
        <div><dt>Tone</dt><dd>{game.tone}</dd></div>
        <div><dt>Interface</dt><dd>{game.uiConcept}</dd></div>
        <div><dt>First playthrough</dt><dd>about {game.estimatedMinutes} minutes</dd></div>
        <div><dt>Endings</dt><dd>{game.endings.length}, each one different</dd></div>
        {#if parent}
          <div><dt>Follows</dt><dd><a href={resolve('/games/[slug]', { slug: parent.slug })}>{parent.title}</a> (plays fine without it)</dd></div>
        {/if}
      </dl>
      <p class="fine">Progress saves automatically in this browser. Headphones help; the music is part of it.</p>
    </div>
  </div>
</article>

<style>
  .game {
    padding: 1.2rem 0 1rem;
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 44px;
    font-family: var(--mono);
    font-size: 0.78rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    text-decoration: none;
  }
  .back svg {
    width: 1.4rem;
    height: 0.7rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
  }
  .layout {
    display: grid;
    gap: 1.6rem;
    margin-top: 0.8rem;
  }
  .cover {
    width: min(70%, 17rem);
    transform: rotate(1.2deg);
  }
  .no {
    font-family: var(--mono);
    font-size: 0.75rem;
    letter-spacing: 0.1em;
    color: var(--muted);
    margin: 0;
  }
  h1 {
    font-size: clamp(2.5rem, 11vw, 4.4rem);
    margin: 0.2rem 0 0;
    letter-spacing: -0.02em;
    font-variation-settings: 'opsz' 72;
  }
  .tagline {
    font-size: 1.3rem;
    font-style: italic;
    margin: 0.5rem 0 1.4rem;
    max-width: 32ch;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem 1.2rem;
    align-items: center;
    margin-bottom: 1.8rem;
  }
  .card {
    margin: 0;
    border-top: 1px solid var(--ink);
    max-width: 36rem;
  }
  .card div {
    display: grid;
    grid-template-columns: 9.5rem 1fr;
    gap: 1rem;
    padding: 0.55rem 0;
    border-bottom: 1px solid var(--rule);
  }
  dt {
    font-family: var(--mono);
    font-size: 0.7rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--muted);
    padding-top: 0.2rem;
  }
  dd {
    margin: 0;
    font-size: 1.02rem;
  }
  .fine {
    font-family: var(--mono);
    font-size: 0.75rem;
    color: var(--muted);
    margin-top: 1.2rem;
    max-width: 50ch;
  }
  @media (max-width: 420px) {
    .card div {
      grid-template-columns: 1fr;
      gap: 0.1rem;
    }
  }
  @media (min-width: 760px) {
    .layout {
      grid-template-columns: minmax(14rem, 21rem) 1fr;
      gap: 3.2rem;
      align-items: start;
    }
    .cover {
      width: 100%;
      position: sticky;
      top: 1.5rem;
    }
  }
</style>
