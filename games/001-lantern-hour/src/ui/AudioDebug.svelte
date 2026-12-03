<script lang="ts">
  // ?debug=audio : audition every track, stem level, effect and receiver voice.
  import type { AudioEngine } from '@taledrop/audio';
  import { tracks, sfx } from '../audio/music.ts';
  import { ReceiverSound } from '../receiver/sound.ts';
  let { audio }: { audio: AudioEngine } = $props();
  let current = $state<string | null>(null);
  let levels = $state<Record<string, number>>({});
  let rx: ReceiverSound | null = null;
  let rxLevel = $state(0.5);
  let rxKind = $state<'none' | 'voice:cosmo' | 'voice:stroud' | 'music:ident' | 'music:pop' | 'morse:SK'>('none');

  function play(id: string) {
    audio.unlock();
    const t = tracks[id];
    levels = Object.fromEntries(t.stems.map((s) => [s.id, t.levels?.[s.id] ?? 1]));
    audio.play(t, { fadeBars: 1 });
    current = id;
  }
  function setLevel(stem: string, v: number) {
    levels = { ...levels, [stem]: v };
    audio.setLevels({ [stem]: v }, 0.3);
  }
  function fx(id: string) {
    audio.unlock();
    audio.sfx(sfx[id]);
  }
  function receiver() {
    audio.unlock();
    if (!audio.buses) return;
    rx ??= new ReceiverSound(audio.buses.ctx, audio.buses.sfx);
    rx.setPower(true);
    const [kind, voice] = rxKind === 'none' ? [null, ''] : (rxKind.split(':') as ['voice' | 'music' | 'morse', string]);
    rx.update(kind, voice, kind ? rxLevel : 0);
  }
  function rxOff() {
    rx?.setPower(false);
  }
</script>

<main class="dbg">
  <h1>Audio debug</h1>
  <p>Every track, stem and effect in The Lantern Hour. Remove <code>?debug=audio</code> from the address to play the game.</p>
  <section>
    <h2>Tracks</h2>
    <div class="grid">
      {#each Object.values(tracks) as t}
        <button aria-pressed={current === t.id} onclick={() => play(t.id)}>{t.title}</button>
      {/each}
      <button onclick={() => { audio.stop(1); current = null; }}>Stop (fade)</button>
    </div>
    {#if current}
      <h3>Stems: {current}</h3>
      {#each tracks[current].stems as s}
        <label>{s.id}<input type="range" min="0" max="1" step="0.05" value={levels[s.id]} oninput={(e) => setLevel(s.id, Number((e.target as HTMLInputElement).value))} /></label>
      {/each}
    {/if}
  </section>
  <section>
    <h2>Effects</h2>
    <div class="grid">{#each Object.keys(sfx) as id}<button onclick={() => fx(id)}>{id}</button>{/each}</div>
  </section>
  <section>
    <h2>Receiver</h2>
    <label>Signal
      <select bind:value={rxKind} onchange={receiver}>
        <option value="none">static only</option>
        <option value="voice:cosmo">voice (Cosmo)</option>
        <option value="voice:stroud">voice (Stroud, ship-to-shore)</option>
        <option value="music:ident">music (Halcyon)</option>
        <option value="music:pop">music (Luxembourg)</option>
        <option value="morse:SK">Morse beacon (SK)</option>
      </select>
    </label>
    <label>Strength<input type="range" min="0" max="1" step="0.05" bind:value={rxLevel} oninput={receiver} /></label>
    <div class="grid"><button onclick={receiver}>Receiver on</button><button onclick={rxOff}>Receiver off</button></div>
  </section>
  <section>
    <h2>Master</h2>
    <div class="grid">
      <button onclick={() => audio.toggleMute()}>Toggle mute</button>
      <label>Volume<input type="range" min="0" max="1" step="0.05" value={audio.volume} oninput={(e) => audio.setVolume(Number((e.target as HTMLInputElement).value))} /></label>
    </div>
  </section>
</main>

<style>
  .dbg {
    max-width: 52rem;
    margin: 0 auto;
    padding: 1.5rem 1.2rem 4rem;
    color: var(--ink);
    background: var(--foolscap);
    min-height: 100dvh;
    font-family: var(--type);
  }
  h1,
  h2 {
    font-family: var(--text);
  }
  section {
    border-top: 1.5px solid var(--ink);
    margin-top: 1.2rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
    gap: 0.5rem;
  }
  button {
    min-height: 44px;
    border: 1.3px solid var(--ink);
    background: transparent;
    color: var(--ink);
    border-radius: 4px;
    font: inherit;
    font-size: 0.85rem;
    cursor: pointer;
    text-align: left;
    padding: 0.4rem 0.6rem;
  }
  button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--foolscap);
  }
  label {
    display: flex;
    gap: 0.8rem;
    align-items: center;
    min-height: 44px;
  }
  input[type='range'] {
    flex: 1;
    max-width: 20rem;
  }
</style>
