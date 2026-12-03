<script lang="ts">
  // The watch log: a ruled foolscap page. Every scene is an entry stamped
  // with its time in the margin; your choice is pencilled in as you go.
  import { tick } from 'svelte';
  import type { AudioEngine } from '@taledrop/audio';
  import type { ChoiceView } from '@taledrop/game-kit';
  import type { Game } from '../game/game.svelte.ts';
  import { sfx } from '../audio/music.ts';
  import Keys from './Keys.svelte';
  import Siege from './Siege.svelte';
  import Combo from '../puzzles/Combo.svelte';
  import Decode from '../puzzles/Decode.svelte';

  let { game, audio, reduced }: { game: Game; audio: AudioEngine; reduced: boolean } = $props();

  const ACTS: Record<number, [string, string, string]> = {
    1: ['Act I', 'Relief', 'Monday 14 November 1966'],
    2: ['Act II', 'Interference', 'Tuesday 15 and Wednesday 16 November'],
    3: ['Act III', 'Dead Air', 'Thursday 17 November'],
    4: ['Act IV', 'The Lantern Hour', 'Friday 18 November'],
  };
  const MS_PER_CHAR = [24, 12, 5, 0];

  const scene = $derived(game.scene);
  const paras = $derived(game.paragraphs);
  const choices = $derived(game.choices);
  const stamp = (t?: string) => (t ? `${t.slice(0, 2)}:${t.slice(2)}` : '');

  let shown = $state(0);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let entryEl: HTMLElement | undefined = $state();
  let announce = $state('');

  function clear() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function revealNext() {
    clear();
    if (shown >= paras.length) return;
    shown++;
    if (shown < paras.length) {
      const ms = MS_PER_CHAR[game.settings.speed] ?? 12;
      const wait = Math.min(2200, Math.max(220, paras[shown - 1].length * ms));
      timer = setTimeout(revealNext, wait);
    }
  }
  function revealAll() {
    clear();
    shown = paras.length;
  }

  let lastEntry = -1;
  $effect(() => {
    const no = game.entryNo;
    if (no === lastEntry) return;
    lastEntry = no;
    clear();
    const instant = reduced || game.settings.speed === 3;
    shown = instant ? paras.length : 0;
    announce = [scene.place, ...paras].filter(Boolean).join('. ');
    if (!instant) timer = setTimeout(revealNext, 80);
    tick().then(() => {
      if (lastEntry > 1) entryEl?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      entryEl?.focus({ preventScroll: true });
    });
  });
  $effect(() => () => clear());

  const done = $derived(shown >= paras.length);

  function choose(c: ChoiceView) {
    audio.sfx(sfx.key);
    const hadItems = game.items.length;
    game.choose(c);
    if (game.items.length > hadItems) audio.sfx(sfx.item);
  }

  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (document.querySelector('dialog[open]')) return;
    if (!done && (e.key === ' ' || e.key === 'Enter') && t === entryEl) {
      e.preventDefault();
      revealAll();
      return;
    }
    if (/^[1-9]$/.test(e.key) && done && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const c = choices[Number(e.key) - 1];
      if (c?.enabled) {
        e.preventDefault();
        choose(c);
      }
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="page">
  <div class="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>

  {#each game.log as e, i (i + '-' + e.scene + '-' + game.entryNo)}
    <article class="entry past" aria-label="Earlier: {e.place ?? ''}">
      <div class="margin" aria-hidden="true">{stamp(e.time)}</div>
      <div class="body">
        {#if e.place}<h2 class="place">{e.place}</h2>{/if}
        {#each e.paras as p}<p>{p}</p>{/each}
        {#if e.choice}<p class="pencil">→ {e.choice}</p>{/if}
      </div>
    </article>
  {/each}

  {#if scene.title && ACTS[scene.act]}
    <header class="act">
      <span>{ACTS[scene.act][0]}</span>
      <strong>{ACTS[scene.act][1]}</strong>
      <span>{ACTS[scene.act][2]}</span>
    </header>
  {/if}

  <article class="entry current" bind:this={entryEl} tabindex="-1" aria-label={scene.place ?? 'Log entry'}>
    <div class="margin" aria-hidden="true">{stamp(scene.time)}</div>
    <div class="body">
      {#if scene.place}<h2 class="place">{scene.place}</h2>{/if}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="text" onclick={() => !done && revealAll()}>
        {#each paras.slice(0, shown) as p, i (i)}
          <p class="arrive">{p}</p>
        {/each}
        {#if !done}<button class="skip" onclick={revealAll}>Show the rest</button>{/if}
      </div>

      {#if done}
        {#if scene.mechanic === 'dial'}
          <div class="task">
            <span class="tag">Watch</span>
            <p>{scene.data?.goal ?? 'Tune the receiver.'}</p>
            <p class="how">Tap or drag the lit dial. ‹ › to fine-tune, LONG / MEDIUM / SHIP to change band. When the eye closes, hold still.</p>
          </div>
        {:else if scene.mechanic === 'decode'}
          <Decode {audio} onsolve={() => game.branch('solved', 'Read it through')} />
        {:else if scene.mechanic === 'combo'}
          <Combo code={scene.data?.code ?? '000'} {audio} onopen={() => game.branch('open', 'Opened the padlock')} />
        {:else if scene.mechanic === 'siege' && game.siege}
          <Siege {game} {audio} />
        {/if}
        {#if choices.length}
          <Keys {choices} onchoose={choose} />
        {/if}
      {/if}
    </div>
  </article>
</div>

<style>
  .page {
    background:
      linear-gradient(90deg, transparent 2.9rem, var(--margin) 2.9rem, var(--margin) calc(2.9rem + 1.5px), transparent calc(2.9rem + 1.5px)),
      repeating-linear-gradient(transparent 0, transparent calc(1.6em - 1px), rgba(64, 108, 150, 0.18) calc(1.6em - 1px), rgba(64, 108, 150, 0.18) 1.6em),
      var(--foolscap);
    color: var(--ink);
    padding: 1.2rem 1rem 3rem 0;
    min-height: 100%;
    border-radius: 3px;
  }
  .entry {
    display: grid;
    grid-template-columns: 2.9rem 1fr;
    gap: 0 0.9rem;
    max-width: calc(34em + 3.8rem);
  }
  .entry:focus {
    outline: none;
  }
  .entry:focus-visible .place {
    outline: 2px solid var(--lamp);
  }
  .past {
    opacity: 0.55;
    font-size: 0.94em;
  }
  .past + .past,
  .past + .current,
  .act + .current {
    margin-top: 0.4rem;
  }
  .margin {
    font-family: var(--type);
    font-size: 0.72rem;
    color: var(--margin);
    text-align: right;
    padding-top: 0.32rem;
    padding-right: 0.15rem;
  }
  .place {
    font-family: var(--engraved);
    font-weight: 400;
    font-size: 0.64rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    margin: 0.25rem 0 0.4rem;
    color: var(--ink);
  }
  p {
    margin: 0 0 0.9em;
  }
  .pencil {
    font-family: var(--type);
    color: #4b4b4b;
    margin-top: -0.2em;
    transform: rotate(-0.4deg);
  }
  .arrive {
    animation: arrive 360ms ease-out both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }
  .skip {
    min-height: 44px;
    border: 0;
    background: none;
    font-family: var(--type);
    font-size: 0.85rem;
    color: var(--margin);
    text-decoration: underline;
    padding: 0;
    cursor: pointer;
  }
  .act {
    display: grid;
    justify-items: start;
    gap: 0.1rem;
    margin: 1.6rem 0 0.8rem calc(2.9rem + 0.9rem);
    padding: 0.7rem 0;
    border-top: 2px solid var(--ink);
    border-bottom: 1px solid var(--ink);
    max-width: 34em;
  }
  .act span {
    font-family: var(--type);
    font-size: 0.78rem;
  }
  .act strong {
    font-family: var(--text);
    font-size: 1.7rem;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .task {
    margin: 0.6rem 0 0.2rem;
    padding: 0.7rem 0.85rem;
    border: 1.5px dashed var(--margin);
    border-radius: 3px;
  }
  .task p {
    margin: 0.2rem 0 0;
  }
  .tag {
    font-family: var(--engraved);
    font-size: 0.6rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--margin);
  }
  .how {
    font-family: var(--type);
    font-size: 0.8rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
