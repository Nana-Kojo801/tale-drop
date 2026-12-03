<script lang="ts">
  import { libraryHref } from '@taledrop/game-kit';
  import type { Game } from '../game/game.svelte.ts';
  import { story } from '../story.ts';
  import Icon from './Icon.svelte';
  let { game, oncredits, onnew }: { game: Game; oncredits: () => void; onnew: () => void } = $props();
  const scene = $derived(game.scene);
  const def = $derived(scene.ending ? story.meta.endings[scene.ending] : null);
  const all = Object.entries(story.meta.endings);
  const found = $derived(game.endingsFound);
  const library = libraryHref(import.meta.env.BASE_URL);
  let heading: HTMLElement | undefined = $state();
  $effect(() => {
    heading?.focus();
  });
</script>

<main class="ending" data-family={def?.family}>
  <article>
    <p class="over">Ending · {found.length} of {all.length} found</p>
    <h1 bind:this={heading} tabindex="-1">{def?.title}</h1>
    <div class="text">
      {#each game.paragraphs as p}<p>{p}</p>{/each}
    </div>
    <p class="end">— End of log —</p>
  </article>
  <aside>
    <h2>Endings</h2>
    <ul>
      {#each all as [id, e]}
        <li class:got={found.includes(id)}>{found.includes(id) ? e.title : 'Not yet found'}{#if found.includes(id)}<small>{e.summary}</small>{/if}</li>
      {/each}
    </ul>
    <div class="actions">
      {#if game.checkpointScene && !game.checkpointScene.ending}
        <button onclick={() => game.restartFromCheckpoint()}>Back to {game.checkpointScene.place ?? 'the last checkpoint'}</button>
      {/if}
      <button onclick={onnew}>Start a new log</button>
      <button onclick={oncredits}>Credits</button>
      <a href={library}><Icon name="anchor" size={18} /> Tale Drop library</a>
    </div>
  </aside>
</main>

<style>
  .ending {
    min-height: 100dvh;
    background: var(--foolscap);
    color: var(--ink);
    display: grid;
    gap: 2rem;
    padding: 2.5rem 1.2rem 3rem;
    justify-content: center;
    grid-template-columns: minmax(0, 36rem);
  }
  .over {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--margin);
    margin: 0;
  }
  h1 {
    font-family: var(--text);
    font-size: clamp(2.3rem, 9vw, 3.4rem);
    line-height: 1;
    margin: 0.4rem 0 1.4rem;
    outline: none;
  }
  .text p {
    margin: 0 0 1em;
  }
  .end {
    font-family: var(--type);
    text-align: center;
    color: var(--margin);
    margin-top: 2rem;
  }
  aside {
    border-top: 2px solid var(--ink);
    padding-top: 1rem;
  }
  h2 {
    font-family: var(--engraved);
    font-size: 0.66rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    margin: 0 0 0.6rem;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0 0 1.2rem;
    display: grid;
    gap: 0.5rem;
    font-family: var(--type);
    font-size: 0.9rem;
  }
  li {
    color: #6b6b62;
  }
  li.got {
    color: var(--ink);
    font-weight: 700;
  }
  li small {
    display: block;
    font-weight: 400;
    font-size: 0.82rem;
  }
  .actions {
    display: grid;
    gap: 0.5rem;
  }
  button,
  a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 50px;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    background: transparent;
    color: var(--ink);
    font-family: var(--engraved);
    font-size: 0.66rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    text-decoration: none;
    cursor: pointer;
  }
  button:first-child {
    background: var(--bakelite);
    color: var(--enamel);
    border-color: var(--bakelite);
  }
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
  @media (min-width: 1000px) {
    .ending {
      grid-template-columns: minmax(0, 36rem) 18rem;
      gap: 4rem;
      padding-top: 4rem;
    }
    aside {
      align-self: start;
      position: sticky;
      top: 2rem;
    }
  }
</style>
