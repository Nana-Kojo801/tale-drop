<script lang="ts">
  import type { AudioEngine } from '@taledrop/audio';
  import type { Game } from '../game/game.svelte.ts';
  import Icon from './Icon.svelte';
  let { game, audio, onclose }: { game: Game; audio: AudioEngine; onclose: () => void } = $props();
  const SIZES = ['Small', 'Medium', 'Large', 'Extra large'];
  const SPEEDS = ['Slow', 'Normal', 'Fast', 'Instant'];
  let prefs = $state({ volume: audio.volume, muted: audio.muted });
  $effect(() => audio.subscribe((p) => (prefs = { volume: p.volume, muted: p.muted })));
  let dlg: HTMLDialogElement | undefined = $state();
  $effect(() => {
    dlg?.showModal();
  });
</script>

<dialog bind:this={dlg} class="sheet" aria-labelledby="set-title" onclose={onclose} oncancel={onclose}>
  <header>
    <h2 id="set-title">Settings</h2>
    <button class="x" onclick={() => dlg?.close()} aria-label="Close settings"><Icon name="close" /></button>
  </header>
  <fieldset>
    <legend>Text size</legend>
    <div class="seg">
      {#each SIZES as s, i}<button aria-pressed={game.settings.textSize === i} onclick={() => game.updateSettings({ textSize: i })}>{s}</button>{/each}
    </div>
  </fieldset>
  <fieldset>
    <legend>Text speed</legend>
    <div class="seg">
      {#each SPEEDS as s, i}<button aria-pressed={game.settings.speed === i} onclick={() => game.updateSettings({ speed: i })}>{s}</button>{/each}
    </div>
  </fieldset>
  <fieldset>
    <legend>Sound</legend>
    <div class="sound">
      <button class="mute" aria-pressed={prefs.muted} onclick={() => audio.toggleMute()}>
        <Icon name={prefs.muted ? 'muted' : 'speaker'} />{prefs.muted ? 'Sound off' : 'Sound on'}
      </button>
      <label class="vol">
        <span>Volume</span>
        <input type="range" min="0" max="1" step="0.05" value={prefs.volume} oninput={(e) => audio.setVolume(Number((e.target as HTMLInputElement).value))} />
      </label>
    </div>
  </fieldset>
  <button class="done" onclick={() => dlg?.close()}>Done</button>
</dialog>

<style>
  .sheet {
    width: min(28rem, calc(100vw - 2rem));
    border: 0;
    border-radius: 10px;
    padding: 1.1rem 1.2rem 1.2rem;
    background: var(--foolscap);
    color: var(--ink);
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }
  .sheet::backdrop {
    background: rgba(29, 23, 19, 0.7);
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h2 {
    font-family: var(--text);
    font-size: 1.4rem;
    margin: 0;
  }
  .x {
    width: 44px;
    height: 44px;
    border: 0;
    background: none;
    color: var(--ink);
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  fieldset {
    border: 0;
    padding: 0;
    margin: 1rem 0 0;
  }
  legend {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--margin);
    margin-bottom: 0.4rem;
  }
  .seg {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
  }
  .seg button,
  .mute,
  .done {
    min-height: 44px;
    border: 1.3px solid var(--ink);
    border-radius: 4px;
    background: transparent;
    color: var(--ink);
    font-family: var(--type);
    font-size: 0.82rem;
    cursor: pointer;
  }
  .seg button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--foolscap);
  }
  .sound {
    display: flex;
    gap: 1rem;
    align-items: center;
    flex-wrap: wrap;
  }
  .mute {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0 0.8rem;
  }
  .vol {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-family: var(--type);
    font-size: 0.85rem;
    flex: 1;
  }
  .vol input {
    flex: 1;
    accent-color: var(--margin);
    min-height: 44px;
  }
  .done {
    margin-top: 1.3rem;
    width: 100%;
    background: var(--bakelite);
    color: var(--enamel);
    border-color: var(--bakelite);
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
</style>
