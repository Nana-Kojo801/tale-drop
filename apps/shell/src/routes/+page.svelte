<script lang="ts">
  import { resolve } from '$app/paths';
  import Cover from '#lib/components/Cover.svelte';
  import Countdown from '#lib/components/Countdown.svelte';
  import PlayLink from '#lib/components/PlayLink.svelte';
  import Progress from '#lib/components/Progress.svelte';
  import { games, latest, pad, formatRelease } from '#lib/registry';

  const shelf = games;
</script>

<svelte:head>
  <title>Tale Drop · a new text adventure every week</title>
  <meta name="description" content="Tale Drop releases one complete text adventure every week: its own story, mechanics, interface and music. Play in the browser." />
</svelte:head>

{#if latest}
  <section class="feature" aria-labelledby="feature-title" style="--game: {latest.accent}">
    <p class="kicker"><span>This week's delivery</span><span class="date">{formatRelease(latest.releasedAt)}</span></p>
    <div class="feature-grid">
      <a class="feature-cover" href={resolve('/games/[slug]', { slug: latest.slug })} aria-hidden="true" tabindex="-1">
        <Cover game={latest} size="lg" />
      </a>
      <div class="feature-text">
        <p class="numeral" aria-hidden="true">{pad(latest.number)}</p>
        <h1 id="feature-title"><a href={resolve('/games/[slug]', { slug: latest.slug })}>{latest.title}</a></h1>
        <p class="tagline">{latest.tagline}</p>
        <dl class="facts">
          <div><dt>Genre</dt><dd>{latest.genre}</dd></div>
          <div><dt>Plays like</dt><dd>{latest.primaryMechanic}</dd></div>
          <div><dt>Length</dt><dd>about {latest.estimatedMinutes} minutes</dd></div>
          <div><dt>Endings</dt><dd>{latest.endings.length}</dd></div>
        </dl>
        <div class="actions">
          <PlayLink game={latest} />
          <Progress game={latest} long />
        </div>
      </div>
    </div>
  </section>
{:else}
  <section class="feature empty" aria-labelledby="empty-title">
    <p class="kicker"><span>The shelf</span></p>
    <h1 id="empty-title">The first game is still at the printer.</h1>
    <p class="tagline">When it arrives it will sit here, with the next one counting down beneath it.</p>
  </section>
{/if}

<Countdown />

<section class="library" aria-labelledby="library-title">
  <header class="lib-head">
    <h2 id="library-title">The library</h2>
    <p>{shelf.length} {shelf.length === 1 ? 'game' : 'games'} on the shelf, newest first.</p>
  </header>
  {#if shelf.length}
    <ol class="ledger">
      {#each shelf as game (game.slug)}
        <li style="--game: {game.accent}">
          <a class="row" href={resolve('/games/[slug]', { slug: game.slug })}>
            <span class="thumb"><Cover {game} size="sm" /></span>
            <span class="no">No. {pad(game.number)}</span>
            <span class="title">{game.title}</span>
            <span class="line">{game.tagline}</span>
            <span class="meta">{game.genre} · {game.estimatedMinutes} min · {game.endings.length} endings</span>
          </a>
          <span class="status"><Progress {game} /></span>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="none">Nothing on the shelf yet.</p>
  {/if}
</section>

<style>
  .feature {
    padding: 1.6rem 0 1.8rem;
  }
  .kicker {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    font-family: var(--mono);
    font-size: 0.75rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    margin: 0 0 1.1rem;
    color: var(--accent-text);
  }
  .kicker .date {
    color: var(--muted);
    letter-spacing: 0.08em;
  }
  .feature-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.4rem;
  }
  .feature-cover {
    display: block;
    width: min(62%, 15rem);
    transform: rotate(-1.5deg);
  }
  .numeral {
    font-family: var(--mono);
    font-size: 0.9rem;
    letter-spacing: 0.2em;
    margin: 0 0 0.2rem;
    color: var(--muted);
  }
  .numeral::before {
    content: 'No. ';
  }
  h1 {
    font-size: clamp(2.4rem, 11vw, 4.6rem);
    margin: 0;
    letter-spacing: -0.02em;
    font-variation-settings: 'opsz' 72;
  }
  h1 a {
    text-decoration: none;
  }
  h1 a:hover {
    text-decoration: underline;
    text-decoration-color: var(--game, var(--accent));
    text-decoration-thickness: 3px;
  }
  .tagline {
    font-size: 1.3rem;
    font-style: italic;
    line-height: 1.35;
    margin: 0.6rem 0 1.1rem;
    max-width: 30ch;
    font-variation-settings: 'opsz' 24;
  }
  .facts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem 1.2rem;
    margin: 0 0 1.4rem;
    max-width: 30rem;
  }
  .facts div {
    border-top: 1px solid var(--rule);
    padding-top: 0.35rem;
  }
  dt {
    font-family: var(--mono);
    font-size: 0.68rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--muted);
  }
  dd {
    margin: 0;
    font-size: 1rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 1.2rem;
  }
  .empty h1 {
    font-size: clamp(2rem, 8vw, 3.4rem);
    max-width: 18ch;
  }

  .library {
    padding-top: 2.2rem;
  }
  .lib-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.3rem 1rem;
    border-bottom: 1px solid var(--ink);
    padding-bottom: 0.5rem;
  }
  .lib-head h2 {
    font-size: 1.8rem;
    margin: 0;
    font-style: italic;
    font-weight: 400;
  }
  .lib-head p {
    margin: 0;
    font-family: var(--mono);
    font-size: 0.75rem;
    color: var(--muted);
  }
  .ledger {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .ledger li {
    position: relative;
    border-bottom: 1px solid var(--rule);
  }
  .row {
    display: grid;
    grid-template-columns: 3.4rem 1fr;
    grid-template-areas:
      'thumb no'
      'thumb title'
      'thumb line'
      'thumb meta';
    column-gap: 1rem;
    padding: 1rem 0 2.4rem;
    text-decoration: none;
    min-height: 44px;
  }
  .row:hover .title {
    text-decoration: underline;
    text-decoration-color: var(--game);
    text-decoration-thickness: 2px;
  }
  .thumb {
    grid-area: thumb;
  }
  .no {
    grid-area: no;
    font-family: var(--mono);
    font-size: 0.72rem;
    letter-spacing: 0.14em;
    color: var(--muted);
  }
  .title {
    grid-area: title;
    font-size: 1.45rem;
    line-height: 1.15;
    font-weight: 500;
  }
  .line {
    grid-area: line;
    font-style: italic;
    color: var(--muted);
    font-size: 1rem;
  }
  .meta {
    grid-area: meta;
    font-family: var(--mono);
    font-size: 0.72rem;
    color: var(--muted);
    margin-top: 0.3rem;
  }
  .status {
    position: absolute;
    left: 4.4rem;
    bottom: 0.8rem;
  }
  .none {
    color: var(--muted);
    font-style: italic;
  }

  @media (min-width: 760px) {
    .feature {
      padding: 2.6rem 0 2.6rem;
    }
    .feature-grid {
      grid-template-columns: minmax(14rem, 22rem) 1fr;
      gap: 3rem;
      align-items: center;
    }
    .feature-cover {
      width: 100%;
    }
    .row {
      grid-template-columns: 4rem 5.5rem 1fr auto;
      grid-template-areas:
        'thumb no title meta'
        'thumb . line .';
      grid-template-rows: auto 1fr;
      align-items: baseline;
      padding: 1.1rem 0;
      column-gap: 1.4rem;
    }
    .thumb {
      align-self: start;
    }
    .meta {
      text-align: right;
      margin: 0;
    }
    .status {
      left: auto;
      right: 0;
      bottom: 1rem;
    }
  }
</style>
