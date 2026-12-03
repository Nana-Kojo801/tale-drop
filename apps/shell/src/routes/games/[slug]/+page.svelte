<script lang="ts">
  import { resolve } from '$app/paths';
  import Cover from '#lib/components/Cover.svelte';
  import Icon from '#lib/components/Icon.svelte';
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

<article class="game">
  <a class="back" href={resolve('/library')}><Icon name="back" size={16} /> Library</a>
  <div class="layout">
    <div class="art"><Cover {game} eager /></div>
    <div class="body">
      <p class="no">No. {pad(game.number)} · {formatRelease(game.releasedAt)}</p>
      <h1>{game.title}</h1>
      <p class="tagline">{game.tagline}</p>
      <div class="actions">
        <PlayLink {game} variant="big" />
        <Progress {game} long />
      </div>
      <dl>
        <div><dt>Genre</dt><dd>{game.genre}</dd></div>
        <div><dt>Plays like</dt><dd>{game.primaryMechanic}{game.secondaryMechanic ? `, with ${game.secondaryMechanic}` : ''}</dd></div>
        <div><dt>Tone</dt><dd>{game.tone}</dd></div>
        <div><dt>Length</dt><dd>About {game.estimatedMinutes} minutes for a first playthrough</dd></div>
        <div><dt>Endings</dt><dd>{game.endings.length}</dd></div>
        {#if parent}
          <div><dt>Follows</dt><dd><a href={resolve('/games/[slug]', { slug: parent.slug })}>{parent.title}</a> (plays fine on its own)</dd></div>
        {/if}
      </dl>
      <p class="fine">Saves automatically in this browser. Sound starts on your first tap; headphones help.</p>
    </div>
  </div>
</article>

<style>
  .game {
    padding: 1.2rem 0 0.5rem;
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 44px;
    text-decoration: none;
    font-size: 0.92rem;
    color: var(--muted);
  }
  .back:hover {
    color: var(--ink);
  }
  .layout {
    display: grid;
    gap: 1.6rem;
    margin-top: 0.5rem;
  }
  .art {
    aspect-ratio: 4 / 3;
    border-radius: 1.25rem;
    overflow: hidden;
  }
  .no {
    font-family: var(--mono);
    font-size: 0.8rem;
    color: var(--muted);
    margin: 0;
  }
  h1 {
    font-family: var(--mono);
    font-size: clamp(2.1rem, 8vw, 3.2rem);
    letter-spacing: -0.035em;
    margin: 0.3rem 0 0.5rem;
  }
  .tagline {
    font-size: 1.2rem;
    color: var(--muted);
    margin: 0 0 1.5rem;
    max-width: 32rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 1.3rem;
    margin-bottom: 1.8rem;
  }
  dl {
    margin: 0;
    background: var(--panel);
    border-radius: 1.1rem;
    padding: 0.4rem 1.2rem;
  }
  dl div {
    display: grid;
    grid-template-columns: 7.5rem 1fr;
    gap: 1rem;
    padding: 0.7rem 0;
    border-bottom: 1px solid var(--line-strong);
  }
  dl div:last-child {
    border-bottom: 0;
  }
  dt {
    font-family: var(--mono);
    font-size: 0.78rem;
    color: var(--muted);
    padding-top: 0.15rem;
  }
  dd {
    margin: 0;
  }
  .fine {
    font-size: 0.88rem;
    color: var(--muted);
    margin-top: 1.1rem;
  }
  @media (max-width: 420px) {
    dl div {
      grid-template-columns: 1fr;
      gap: 0.1rem;
    }
  }
  @media (min-width: 900px) {
    .layout {
      grid-template-columns: 1.05fr 1fr;
      gap: 3rem;
      align-items: start;
    }
    .art {
      position: sticky;
      top: 1.5rem;
    }
  }
</style>
