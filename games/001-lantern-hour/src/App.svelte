<script lang="ts">
  import '@fontsource-variable/literata/opsz.css';
  import '@fontsource-variable/literata/opsz-italic.css';
  import '@fontsource/courier-prime/400.css';
  import '@fontsource/courier-prime/700.css';
  import '@fontsource/michroma/400.css';
  import { onMount } from 'svelte';
  import { createAudioEngine } from '@taledrop/audio';
  import { Game } from './game/game.svelte.ts';
  import { trackFor } from './audio/music.ts';
  import Receiver from './ui/Receiver.svelte';
  import Journal from './ui/Journal.svelte';
  import LogPage from './ui/LogPage.svelte';
  import Title from './ui/Title.svelte';
  import Settings from './ui/Settings.svelte';
  import Menu from './ui/Menu.svelte';
  import Ending from './ui/Ending.svelte';
  import Credits from './ui/Credits.svelte';
  import ErrorScreen from './ui/ErrorScreen.svelte';
  import AudioDebug from './ui/AudioDebug.svelte';
  import Icon from './ui/Icon.svelte';

  const debugAudio = new URLSearchParams(location.search).get('debug') === 'audio';
  const audio = createAudioEngine();
  const game = new Game();

  let loading = $state(true);
  let canContinue = $state(game.inspect() !== 'empty');
  let showSettings = $state(false);
  let showMenu = $state(false);
  let showBook = $state(false);
  let muted = $state(audio.muted);
  let reduced = $state(false);
  let wide = $state(false);

  onMount(() => {
    const unsub = audio.subscribe((p) => (muted = p.muted));
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const wq = matchMedia('(min-width: 1000px)');
    const upd = () => {
      reduced = mq.matches;
      wide = wq.matches;
    };
    upd();
    mq.addEventListener('change', upd);
    wq.addEventListener('change', upd);
    // Audio only after the first real gesture.
    const unlock = () => {
      if (audio.unlock()) audio.flushPending();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    const vis = () => (document.visibilityState === 'hidden' ? game.pauseClock() : game.resumeClock());
    document.addEventListener('visibilitychange', vis);
    // Fonts are small and self-hosted; wait briefly so the first screen doesn't reflow.
    const done = () => (loading = false);
    Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]).then(done, done);
    return () => {
      unsub();
      mq.removeEventListener('change', upd);
      wq.removeEventListener('change', upd);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', vis);
    };
  });

  // Music follows the story's `music:` headers; the title has its own theme.
  $effect(() => {
    if (debugAudio) return;
    const id = game.phase === 'title' || game.phase === 'credits' ? (game.phase === 'credits' ? (game.music ?? 'title') : 'title') : game.music;
    const t = trackFor(id);
    if (!t) audio.stop(2.5);
    else audio.play(t, { fadeBars: id === 'boarding' ? 0.5 : 2, immediate: id === 'boarding' });
  });
  // The boarding cue reacts to the fight: the lead enters with the appeal, the stabs grow with door damage.
  $effect(() => {
    const s = game.siege;
    if (!s || game.music !== 'boarding') return;
    const worst = Math.max(s.damage.west, s.damage.north, s.damage.hatch);
    audio.setLevels({ lead: s.appeal > 0 || s.fleetEta !== null ? 1 : 0, stabs: 0.35 + worst * 0.25, hats: s.genUp ? 1 : 0.4 }, 1);
  });

  const SIZES = [0.94, 1, 1.12, 1.26];
  const live = $derived(game.phase === 'playing' && game.scene.mechanic === 'dial');
  const inSiege = $derived(game.phase === 'playing' && game.scene.mechanic === 'siege');

  function newGame() {
    game.newGame();
    canContinue = true;
  }
  function continueGame() {
    game.continueGame();
  }
  function toTitle() {
    showMenu = false;
    game.persist();
    game.phase = 'title';
    canContinue = game.inspect() !== 'empty';
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && game.phase === 'playing' && !showSettings && !showMenu && !showBook) {
      showMenu = true;
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="root" style:--scale={SIZES[game.settings.textSize] ?? 1}>
  {#if debugAudio}
    <AudioDebug {audio} />
  {:else}
    <svelte:boundary>
      {#if loading}
        <main class="loading" aria-busy="true"><span class="warm"></span><p>Valves warming up…</p></main>
      {:else if game.phase === 'title'}
        <Title {canContinue} endings={game.endingsFound} onnew={newGame} oncontinue={continueGame} onsettings={() => (showSettings = true)} />
      {:else if game.phase === 'ending'}
        <Ending {game} oncredits={() => (game.phase = 'credits')} onnew={newGame} />
      {:else if game.phase === 'credits'}
        <Credits onback={() => (game.phase = game.scene.ending ? 'ending' : 'title')} />
      {:else}
        <div class="desk" class:siege={inSiege}>
          <header class="bar">
            <span class="name">The Lantern Hour</span>
            <div class="tools">
              {#if !wide}
                <button onclick={() => (showBook = true)} aria-label="Open the log book"><Icon name="pencil" /></button>
              {/if}
              <button onclick={() => audio.toggleMute()} aria-label={muted ? 'Sound on' : 'Sound off'} aria-pressed={muted}><Icon name={muted ? 'muted' : 'speaker'} /></button>
              <button onclick={() => (showMenu = true)} aria-label="Pause menu"><Icon name="menu" /></button>
            </div>
          </header>
          {#if game.loadNote}
            <p class="note" role="status">{game.loadNote} <button onclick={() => (game.loadNote = null)}>OK</button></p>
          {/if}
          <aside class="panel" class:live>
            {#if live || wide}
              <Receiver {game} {audio} {live} keys={!showSettings && !showMenu && !showBook} />
            {/if}
            {#if wide}
              <div class="bookwrap"><Journal {game} /></div>
            {/if}
          </aside>
          <main class="sheet" style:font-size="calc(var(--body) * var(--scale))">
            <LogPage {game} {audio} {reduced} />
          </main>
        </div>
        {#if showBook}
          <dialog
            class="bookdlg"
            aria-label="Log book"
            {@attach (d: HTMLDialogElement) => d.showModal()}
            onclose={() => (showBook = false)}
            oncancel={() => (showBook = false)}
          >
            <div class="bookhead"><h2>Log book</h2><button onclick={() => (showBook = false)} aria-label="Close the log book"><Icon name="close" /></button></div>
            <Journal {game} />
          </dialog>
        {/if}
        {#if showMenu}
          <Menu {game} onclose={() => (showMenu = false)} onsettings={() => { showMenu = false; showSettings = true; }} ontitle={toTitle} />
        {/if}
      {/if}
      {#if showSettings}
        <Settings {game} {audio} onclose={() => (showSettings = false)} />
      {/if}
      {#snippet failed(error)}
        <ErrorScreen {error} />
      {/snippet}
    </svelte:boundary>
  {/if}
</div>

<style>
  :global(:root) {
    --bakelite: #1d1713;
    --enamel: #ebe2cc;
    --foolscap: #e6e5d6;
    --ink: #1c2833;
    --margin: #a3342a;
    --lamp: #f2ad3a;
    --eye: #63e391;
    --text: 'Literata Variable', Georgia, serif;
    --type: 'Courier Prime', 'Courier New', monospace;
    --engraved: 'Michroma', 'Courier Prime', sans-serif;
    --body: 1.125rem;
    color-scheme: light;
  }
  @media (min-width: 1000px) {
    :global(:root) {
      --body: 1.1875rem;
    }
  }
  :global(*, *::before, *::after) {
    box-sizing: border-box;
  }
  :global(html, body) {
    margin: 0;
    background: var(--bakelite);
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }
  :global(body) {
    font-family: var(--text);
    font-size: var(--body);
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }
  @media (prefers-reduced-motion: reduce) {
    :global(*, *::before, *::after) {
      animation: none !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  .loading {
    min-height: 100dvh;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 1rem;
    color: var(--enamel);
    font-family: var(--type);
  }
  .warm {
    width: 26px;
    height: 46px;
    border-radius: 13px 13px 4px 4px;
    background: radial-gradient(circle at 50% 70%, var(--lamp), transparent 60%);
    animation: warm 1.6s ease-in-out infinite alternate;
  }
  @keyframes warm {
    from {
      opacity: 0.3;
    }
  }
  .desk {
    min-height: 100dvh;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    grid-template-areas: 'bar' 'panel' 'sheet';
    background: var(--bakelite);
  }
  .bar {
    grid-area: bar;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.2rem 0.4rem 0.2rem 1rem;
    color: var(--enamel);
    background: var(--bakelite);
    position: sticky;
    top: 0;
    z-index: 5;
    border-bottom: 1px solid #000;
  }
  .name {
    font-family: var(--engraved);
    font-size: 0.6rem;
    letter-spacing: 0.24em;
    text-transform: uppercase;
  }
  .tools {
    display: flex;
  }
  .tools button,
  .bookhead button {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    border-radius: 6px;
  }
  .tools button:focus-visible,
  .bookhead button:focus-visible,
  .note button:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: -2px;
  }
  .note {
    margin: 0;
    padding: 0.6rem 1rem;
    background: var(--lamp);
    color: var(--bakelite);
    font-family: var(--type);
    font-size: 0.85rem;
  }
  .note button {
    min-height: 36px;
    margin-left: 0.5rem;
    border: 1.5px solid var(--bakelite);
    background: none;
    border-radius: 4px;
    font: inherit;
    cursor: pointer;
  }
  .panel {
    grid-area: panel;
  }
  .panel.live {
    position: sticky;
    top: 46px;
    z-index: 4;
    padding: 0.5rem 0.5rem 0;
    background: var(--bakelite);
  }
  .sheet {
    grid-area: sheet;
    padding: 0.5rem 0.5rem 0;
  }
  .bookdlg {
    width: min(34rem, calc(100vw - 1rem));
    max-height: calc(100dvh - 2rem);
    border: 0;
    padding: 0.8rem;
    border-radius: 10px;
    background: var(--bakelite);
    color: var(--enamel);
    --book-max: calc(100dvh - 10rem);
  }
  .bookdlg::backdrop {
    background: rgba(0, 0, 0, 0.6);
  }
  .bookhead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  .bookhead h2 {
    font-family: var(--engraved);
    font-size: 0.66rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    margin: 0;
  }
  @media (min-width: 1000px) {
    .desk {
      grid-template-columns: 26rem minmax(0, 1fr);
      grid-template-rows: auto 1fr;
      grid-template-areas: 'bar bar' 'panel sheet';
    }
    .panel,
    .panel.live {
      position: sticky;
      top: 46px;
      align-self: start;
      max-height: calc(100dvh - 46px);
      overflow: auto;
      padding: 1rem 0 1rem 1rem;
      display: grid;
      gap: 1rem;
      z-index: 1;
    }
    .bookwrap {
      --book-max: none;
    }
    .sheet {
      padding: 1rem 1rem 0;
    }
  }
</style>
