<script lang="ts">
  // Pause: the game waits (music keeps its place, nothing advances).
  import { libraryHref } from '@taledrop/game-kit';
  import type { Game } from '../game/game.svelte.ts';
  import Icon from './Icon.svelte';
  let { game, onclose, onsettings, ontitle }: { game: Game; onclose: () => void; onsettings: () => void; ontitle: () => void } = $props();
  let dlg: HTMLDialogElement | undefined = $state();
  let confirm = $state(false);
  $effect(() => {
    dlg?.showModal();
  });
  const cp = $derived(game.checkpointScene);
  const library = libraryHref(import.meta.env.BASE_URL);
</script>

<dialog bind:this={dlg} class="sheet" aria-labelledby="menu-title" onclose={onclose} oncancel={onclose}>
  <h2 id="menu-title">Paused</h2>
  <p class="meta">{game.minutesPlayed()} minutes on this log. Saved as you go.</p>
  <div class="list">
    <button class="primary" onclick={() => dlg?.close()}>Back to the watch</button>
    <button onclick={onsettings}><Icon name="valve" size={18} /> Settings</button>
    {#if cp}
      {#if confirm}
        <div class="confirm">
          <p>Go back to {cp.place ?? 'the last checkpoint'}{cp.time ? `, ${cp.time.slice(0, 2)}:${cp.time.slice(2)}` : ''}? Anything since then is lost.</p>
          <button onclick={() => { game.restartFromCheckpoint(); dlg?.close(); }}>Yes, go back</button>
          <button onclick={() => (confirm = false)}>No</button>
        </div>
      {:else}
        <button onclick={() => (confirm = true)}>Go back to the last checkpoint</button>
      {/if}
    {/if}
    <button onclick={ontitle}>Title screen</button>
    <a href={library}><Icon name="anchor" size={18} /> Tale Drop library</a>
  </div>
</dialog>

<style>
  .sheet {
    width: min(24rem, calc(100vw - 2rem));
    border: 0;
    border-radius: 10px;
    padding: 1.2rem;
    background: var(--bakelite);
    color: var(--enamel);
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }
  .sheet::backdrop {
    background: rgba(29, 23, 19, 0.7);
  }
  h2 {
    font-family: var(--text);
    font-size: 1.6rem;
    margin: 0;
  }
  .meta {
    font-family: var(--type);
    font-size: 0.82rem;
    opacity: 0.8;
    margin: 0.3rem 0 1rem;
  }
  .list {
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
    border: 1.5px solid rgba(235, 226, 204, 0.4);
    border-radius: 6px;
    background: transparent;
    color: var(--enamel);
    font-family: var(--engraved);
    font-size: 0.68rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    text-decoration: none;
    cursor: pointer;
  }
  .primary {
    background: var(--lamp);
    color: var(--bakelite);
    border-color: var(--lamp);
  }
  .confirm {
    border: 1.5px solid var(--lamp);
    padding: 0.7rem;
    border-radius: 6px;
    display: grid;
    gap: 0.45rem;
  }
  .confirm p {
    margin: 0;
    font-size: 0.92rem;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
</style>
