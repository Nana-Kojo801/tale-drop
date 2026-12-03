<script lang="ts">
  import { resolve } from '$app/paths';
  import Countdown from '#lib/components/Countdown.svelte';
  import Cover from '#lib/components/Cover.svelte';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { games, latest, pad } from '#lib/registry';

  const featured = games.slice(0, 3);
</script>

<svelte:head>
  <title>Tale Drop · Text adventures, like never before</title>
  <meta name="description" content="Tale Drop releases one complete text adventure every week, with its own story, mechanics, interface and music. Play in your browser." />
</svelte:head>

<section class="hero" aria-labelledby="hero-title">
  <div class="copy">
    <h1 id="hero-title">Text Adventures.<br />Like <em>Never</em> Before.</h1>
    <p class="lede">Dive into immersive text-based adventures, make choices, and shape your own story. A new one arrives every week.</p>
    <a class="cta" href="#featured">Browse Adventures <Icon name="arrow" size={18} /></a>
  </div>
  {#if latest}
    <a class="art" href={resolve('/games/[slug]', { slug: latest.slug })} aria-label="This week: No. {pad(latest.number)}, {latest.title}">
      <Cover game={latest} eager />
      <span class="art-caption"><span class="mono">This week · No. {pad(latest.number)}</span>{latest.title}</span>
    </a>
  {/if}
</section>

<Countdown />

<section id="featured" class="featured" aria-labelledby="featured-title">
  <header>
    <h2 id="featured-title">Featured Adventures</h2>
    <span class="rule" aria-hidden="true"></span>
    <a class="all" href={resolve('/library')}>View all <Icon name="arrow" size={16} /></a>
  </header>
  {#if featured.length}
    <div class="grid">
      {#each featured as game (game.slug)}
        <GameCard {game} />
      {/each}
    </div>
  {:else}
    <p class="empty">The first adventure is still being written.</p>
  {/if}
</section>

<style>
  .hero {
    display: grid;
    gap: 1.8rem;
    padding: 2.2rem 0 2rem;
  }
  h1 {
    font-family: var(--mono);
    font-weight: 700;
    font-size: clamp(2rem, 8.4vw, 3.3rem);
    letter-spacing: -0.035em;
    line-height: 1.12;
    margin: 0 0 1rem;
  }
  h1 em {
    font-style: italic;
    font-weight: 600;
  }
  .lede {
    font-size: 1.12rem;
    color: var(--muted);
    max-width: 30rem;
    margin: 0 0 1.6rem;
  }
  .cta {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.7rem;
    min-height: 52px;
    padding: 0 1.9rem;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    text-decoration: none;
    font-weight: 500;
    transition: background 150ms ease, transform 120ms ease;
  }
  .cta:hover {
    background: var(--ink-hover);
  }
  .cta:active {
    transform: scale(0.98);
  }
  .art {
    position: relative;
    display: block;
    aspect-ratio: 4 / 3;
    border-radius: 1.25rem;
    overflow: hidden;
    text-decoration: none;
  }
  .art-caption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: grid;
    gap: 0.1rem;
    padding: 2.2rem 1.2rem 1rem;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.72));
    color: #f5f5f5;
    font-weight: 600;
    font-size: 1.15rem;
  }
  .art-caption .mono {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 400;
    letter-spacing: 0.04em;
    opacity: 0.85;
  }
  .featured {
    padding-top: 2.4rem;
  }
  .featured header {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    margin-bottom: 1.1rem;
  }
  h2 {
    font-family: var(--mono);
    font-weight: 600;
    font-size: 1.25rem;
    letter-spacing: -0.01em;
    margin: 0;
    white-space: nowrap;
  }
  .rule {
    flex: 1;
    height: 1px;
    background: var(--line-strong);
    display: none;
  }
  .all {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    text-decoration: none;
    font-size: 0.92rem;
    min-height: 44px;
  }
  .all:hover {
    text-decoration: underline;
  }
  .grid {
    display: grid;
    gap: 0.9rem;
  }
  .empty {
    color: var(--muted);
  }
  @media (min-width: 600px) {
    .cta {
      display: inline-flex;
    }
  }
  @media (min-width: 900px) {
    .hero {
      grid-template-columns: 1.12fr 1fr;
      align-items: center;
      gap: 2.5rem;
      padding: 3.5rem 0 2.6rem;
    }
    .rule {
      display: block;
    }
    .grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 1.4rem;
    }
  }
</style>
