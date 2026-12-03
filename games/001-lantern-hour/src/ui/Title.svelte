<script lang="ts">
  import { libraryHref } from '@taledrop/game-kit';
  import Icon from './Icon.svelte';
  let {
    canContinue,
    endings,
    onnew,
    oncontinue,
    onsettings,
  }: { canContinue: boolean; endings: string[]; onnew: () => void; oncontinue: () => void; onsettings: () => void } = $props();
  let confirming = $state(false);
  const library = libraryHref(import.meta.env.BASE_URL);
</script>

<main class="title">
  <div class="plate">
    <p class="over">Radio Halcyon · 227 metres · Black Deep Fort</p>
    <h1>The Lantern<br />Hour</h1>
    <p class="sub">Four days on a sea fort in November 1966. One long night.</p>
    <div class="actions">
      {#if canContinue}
        <button class="primary" onclick={oncontinue}>Continue the watch</button>
        {#if confirming}
          <div class="confirm" role="alert">
            <p>Start again from Monday? Your current log will be cleared.</p>
            <button onclick={onnew}>Yes, start again</button>
            <button onclick={() => (confirming = false)}>Keep my log</button>
          </div>
        {:else}
          <button onclick={() => (confirming = true)}>Start a new log</button>
        {/if}
      {:else}
        <button class="primary" onclick={onnew}>Begin</button>
      {/if}
      <button onclick={onsettings}><Icon name="valve" size={18} /> Settings</button>
    </div>
    {#if endings.length}<p class="found">Endings found: {endings.length} of 4</p>{/if}
    <p class="phones">Best with sound on. Headphones help.</p>
  </div>
  <a class="lib" href={library}><Icon name="anchor" size={18} /> Tale Drop library</a>
</main>

<style>
  .title {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 2rem 1.2rem 4.5rem;
    background:
      radial-gradient(60% 40% at 50% 30%, rgba(242, 173, 58, 0.16), transparent 70%),
      var(--bakelite);
    color: var(--enamel);
    position: relative;
  }
  .plate {
    max-width: 30rem;
    width: 100%;
  }
  .over {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--lamp);
    margin: 0 0 1.2rem;
  }
  h1 {
    font-family: var(--text);
    font-weight: 600;
    font-size: clamp(3rem, 15vw, 5rem);
    line-height: 0.95;
    letter-spacing: -0.02em;
    margin: 0 0 1rem;
  }
  .sub {
    font-size: 1.12rem;
    margin: 0 0 2rem;
    opacity: 0.9;
  }
  .actions {
    display: grid;
    gap: 0.6rem;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 52px;
    border: 1.5px solid rgba(235, 226, 204, 0.4);
    border-radius: 6px;
    background: transparent;
    color: var(--enamel);
    font-family: var(--engraved);
    font-size: 0.72rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    cursor: pointer;
  }
  button:hover {
    border-color: var(--enamel);
  }
  .primary {
    background: var(--lamp);
    border-color: var(--lamp);
    color: var(--bakelite);
    box-shadow: 0 4px 0 #9b6a19;
  }
  .primary:active {
    transform: translateY(4px);
    box-shadow: none;
  }
  button:focus-visible,
  .lib:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 3px;
  }
  .confirm {
    border: 1.5px solid var(--margin);
    padding: 0.8rem;
    border-radius: 6px;
    display: grid;
    gap: 0.5rem;
  }
  .confirm p {
    margin: 0;
  }
  .found,
  .phones {
    font-family: var(--type);
    font-size: 0.85rem;
    opacity: 0.8;
    margin: 1.2rem 0 0;
  }
  .phones {
    margin-top: 0.4rem;
  }
  .lib {
    position: absolute;
    left: 1.2rem;
    bottom: 1.2rem;
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    min-height: 44px;
    color: var(--enamel);
    font-family: var(--type);
    font-size: 0.85rem;
    opacity: 0.8;
  }
</style>
