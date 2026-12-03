<script lang="ts">
  // Paley's combination padlock: three brass wheels, 0 to 9. Wrong numbers
  // only rattle; there is no limit and no penalty.
  import type { AudioEngine } from '@taledrop/audio';
  import { sfx } from '../audio/music.ts';
  import Icon from '../ui/Icon.svelte';

  let { code, audio, onopen }: { code: string; audio: AudioEngine; onopen: () => void } = $props();
  let wheels = $state([0, 0, 0]);
  let tries = $state(0);
  let shaking = $state(false);

  function turn(i: number, d: number) {
    wheels[i] = (wheels[i] + d + 10) % 10;
    audio.sfx(sfx.wheel);
  }
  function pull() {
    if (wheels.join('') === code) {
      audio.sfx(sfx.success);
      onopen();
    } else {
      tries++;
      audio.sfx(sfx.rattle);
      shaking = true;
      setTimeout(() => (shaking = false), 380);
    }
  }
</script>

<div class="lock" class:shaking>
  <div class="shackle" aria-hidden="true"></div>
  <div class="body">
    <p class="maker">PALEY · SPARES</p>
    <div class="wheels">
      {#each wheels as w, i}
        <div class="wheel">
          <button onclick={() => turn(i, 1)} aria-label="Wheel {i + 1} up"><Icon name="up" size={18} /></button>
          <span class="digit" aria-live="polite" aria-label="Wheel {i + 1}: {w}">{w}</span>
          <button onclick={() => turn(i, -1)} aria-label="Wheel {i + 1} down"><Icon name="down" size={18} /></button>
        </div>
      {/each}
    </div>
    <button class="pull" onclick={pull}>Pull the shackle</button>
    {#if tries > 0}<p class="note">It rattles and holds. {tries > 2 ? 'Paley wrote the number down somewhere you have already been.' : ''}</p>{/if}
  </div>
</div>

<style>
  .lock {
    margin: 1.4rem auto 0.5rem;
    max-width: 19rem;
    text-align: center;
  }
  .shaking {
    animation: shake 0.36s;
  }
  @keyframes shake {
    25% { transform: translateX(-5px) rotate(-1deg); }
    50% { transform: translateX(4px) rotate(1deg); }
    75% { transform: translateX(-3px); }
  }
  .shackle {
    width: 7.5rem;
    height: 4.2rem;
    margin: 0 auto -0.6rem;
    border: 0.85rem solid #8d8f93;
    border-bottom: 0;
    border-radius: 4rem 4rem 0 0;
  }
  .body {
    background: linear-gradient(160deg, #c9a24a, #8e6d22);
    border-radius: 14px;
    padding: 0.9rem 1rem 1rem;
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.35), 0 6px 14px rgba(0, 0, 0, 0.3);
    color: #2a1e08;
  }
  .maker {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.25em;
    margin: 0 0 0.6rem;
  }
  .wheels {
    display: flex;
    justify-content: center;
    gap: 0.6rem;
  }
  .wheel {
    display: grid;
    gap: 4px;
  }
  .wheel button {
    min-width: 48px;
    min-height: 44px;
    border: 0;
    border-radius: 6px;
    background: rgba(42, 30, 8, 0.18);
    color: #2a1e08;
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  .digit {
    display: grid;
    place-items: center;
    height: 3.2rem;
    font-family: var(--type);
    font-weight: 700;
    font-size: 2rem;
    background: linear-gradient(#f3e9c9, #d3c49a 50%, #f3e9c9);
    border-radius: 4px;
    box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.35);
  }
  .pull {
    margin-top: 0.9rem;
    width: 100%;
    min-height: 48px;
    border: 0;
    border-radius: 6px;
    font-family: var(--engraved);
    font-size: 0.7rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--enamel);
    background: var(--bakelite);
    box-shadow: 0 3px 0 #000;
    cursor: pointer;
  }
  .pull:active {
    transform: translateY(3px);
    box-shadow: none;
  }
  button:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }
  .note {
    font-family: var(--type);
    font-size: 0.85rem;
    margin: 0.6rem 0 0;
  }
</style>
