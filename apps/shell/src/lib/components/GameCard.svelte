<script lang="ts">
  import { resolve } from '$app/paths';
  import { pad, type GameEntry } from '#lib/registry';
  import Cover from './Cover.svelte';
  import PlayLink from './PlayLink.svelte';
  import Progress from './Progress.svelte';

  let { game }: { game: GameEntry } = $props();
</script>

<article class="card">
  <a class="thumb" href={resolve('/games/[slug]', { slug: game.slug })} tabindex="-1" aria-hidden="true">
    <Cover {game} />
  </a>
  <div class="body">
    <p class="no">No. {pad(game.number)} · {game.estimatedMinutes} min</p>
    <h3><a href={resolve('/games/[slug]', { slug: game.slug })}>{game.title}</a></h3>
    <p class="tag">{game.tagline}</p>
    <div class="foot">
      <span class="wide"><PlayLink {game} /></span>
      <Progress {game} />
    </div>
  </div>
  <span class="narrow"><PlayLink {game} variant="round" /></span>
</article>

<style>
  .card {
    display: grid;
    grid-template-columns: 6.2rem 1fr auto;
    align-items: center;
    gap: 0.95rem;
    padding: 0.6rem 0.8rem 0.6rem 0.6rem;
    border: 1px solid var(--line);
    border-radius: 1rem;
    background: var(--card);
  }
  .thumb {
    display: block;
    aspect-ratio: 1;
    border-radius: 0.7rem;
    overflow: hidden;
  }
  .no {
    font-family: var(--mono);
    font-size: 0.7rem;
    color: var(--muted);
    margin: 0 0 0.15rem;
  }
  h3 {
    font-size: 1.05rem;
    font-weight: 600;
    margin: 0 0 0.2rem;
    letter-spacing: -0.01em;
  }
  h3 a {
    text-decoration: none;
  }
  h3 a:hover {
    text-decoration: underline;
  }
  .tag {
    margin: 0;
    color: var(--muted);
    font-size: 0.9rem;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    margin-top: 0.35rem;
    min-height: 1rem;
  }
  .wide {
    display: none;
  }
  @media (min-width: 760px) {
    .card {
      grid-template-columns: 8.5rem 1fr;
      align-items: stretch;
      padding: 0;
      overflow: hidden;
      gap: 1.1rem;
    }
    .thumb {
      aspect-ratio: auto;
      height: 100%;
      min-height: 8.5rem;
      border-radius: 0;
    }
    .body {
      padding: 1rem 1rem 1rem 0;
    }
    .wide {
      display: inline-flex;
    }
    .narrow {
      display: none;
    }
    .foot {
      margin-top: 0.75rem;
    }
  }
</style>
