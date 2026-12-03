<script lang="ts">
  // The R1155: a lit slide-rule dial, a magic-eye tuning indicator and
  // range keys. Live only during a watch (a `mechanic: dial` scene).
  import { onDestroy } from 'svelte';
  import type { AudioEngine } from '@taledrop/audio';
  import type { Game } from '../game/game.svelte.ts';
  import { ranges, printed, signals, type RangeId } from '../story.ts';
  import { strongest, LockTracker, dialPos, snap, metres } from '../receiver/signal.ts';
  import { ReceiverSound } from '../receiver/sound.ts';
  import { sfx } from '../audio/music.ts';

  let { game, audio, live, keys = true }: { game: Game; audio: AudioEngine; live: boolean; keys?: boolean } = $props();

  const RANGE_IDS: RangeId[] = ['long', 'medium', 'ship'];
  const range = $derived(game.tuning.range);
  const r = $derived(ranges[range]);
  const freq = $derived(game.tuning.freq[range]);

  let level = $state(0); // signal strength at the needle, 0..1
  let settling = $state(0);
  const tracker = new LockTracker();
  let sound: ReceiverSound | null = null;
  let raf = 0;

  function setFreq(f: number) {
    const v = snap(f, r.step, r.min, r.max);
    if (v === freq) return;
    game.setTuning({ range, freq: { ...game.tuning.freq, [range]: v } });
  }
  function setRange(id: RangeId) {
    if (id === range) return;
    game.setTuning({ range: id, freq: { ...game.tuning.freq } });
    tracker.reset();
    audio.sfx(sfx.key);
  }
  function nudge(steps: number) {
    setFreq(freq + steps * r.step);
  }

  // Scale ticks for the glass.
  const scale = $derived.by(() => {
    const spec = { long: [5, 25], medium: [20, 100], ship: [50, 400] }[range];
    const ticks: { f: number; major: boolean }[] = [];
    for (let f = Math.ceil(r.min / spec[0]) * spec[0]; f <= r.max; f += spec[0]) ticks.push({ f, major: f % spec[1] === 0 });
    return ticks;
  });
  const stations = $derived(printed.filter((p) => p.range === range));
  const marks = $derived.by(() => {
    void game.version;
    const seen = new Map<number, { f: number; heard: boolean; label: string }>();
    for (const [id, s] of Object.entries(signals)) {
      if (s.range !== range || !game.check(s.knownIf)) continue;
      const heard = game.heardEver.includes(id);
      const prev = seen.get(s.freq);
      seen.set(s.freq, { f: s.freq, heard: heard || !!prev?.heard, label: s.label });
    }
    return [...seen.values()];
  });

  // Live loop: strength, lock, and the sound.
  function frame(now: number) {
    const onAir = game.onAir.filter((s) => s.range === range);
    const best = strongest(onAir, freq);
    level = best.s;
    const sig = best.id && best.s > 0.02 ? signals[best.id] : null;
    if (!sound && audio.unlocked && audio.buses) {
      sound = new ReceiverSound(audio.buses.ctx, audio.buses.sfx);
      sound.setPower(true);
    }
    sound?.update(sig ? sig.kind : null, sig ? sig.voice : '', best.s);
    const locked = tracker.update(now, freq, best);
    settling = tracker.progress(now);
    if (locked) {
      audio.sfx(sfx.lock);
      game.branch(`sig:${locked}`, `Locked on ${signals[locked].freq} kc/s`);
    }
    raf = requestAnimationFrame(frame);
  }

  $effect(() => {
    if (!live) return;
    tracker.reset();
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      level = 0;
      settling = 0;
      if (sound) {
        const s = sound;
        sound = null;
        s.setPower(false);
        setTimeout(() => s.dispose(), 400);
      }
    };
  });
  onDestroy(() => sound?.dispose());

  // Dragging the glass: a tap jumps the needle; a drag is geared down for fine work.
  let glass: SVGSVGElement | undefined = $state();
  let drag: { x: number; f: number; moved: boolean } | null = null;
  const toFreq = (clientX: number) => {
    const b = glass!.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - b.left - b.width * 0.03) / (b.width * 0.94)));
    return r.min + x * (r.max - r.min);
  };
  function down(e: PointerEvent) {
    if (!glass) return;
    glass.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, f: freq, moved: false };
  }
  function move(e: PointerEvent) {
    if (!drag || !glass) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 3) drag.moved = true;
    if (!drag.moved) return;
    const span = r.max - r.min;
    const perPx = (span / (glass.getBoundingClientRect().width * 0.94)) * 0.35;
    setFreq(drag.f + dx * perPx);
  }
  function up(e: PointerEvent) {
    if (drag && !drag.moved) setFreq(toFreq(e.clientX));
    drag = null;
  }

  function onKey(e: KeyboardEvent) {
    if (!live || !keys) return;
    const t = e.target as HTMLElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      nudge(dir * (e.shiftKey ? r.coarse / r.step : 1));
    } else if (e.key === '[' || e.key === ']') {
      const i = RANGE_IDS.indexOf(range) + (e.key === '[' ? -1 : 1);
      if (i >= 0 && i < RANGE_IDS.length) setRange(RANGE_IDS[i]);
    }
  }

  const X = (f: number) => 24 + dialPos(f, r.min, r.max) * 552;
  // Magic eye: the dark wedge narrows as the signal strengthens.
  const wedge = $derived.by(() => {
    const a = ((live ? 8 + 112 * (1 - level) : 150) * Math.PI) / 180;
    const R = 19;
    const x1 = 24 + R * Math.sin(-a / 2);
    const y1 = 24 - R * Math.cos(-a / 2);
    const x2 = 24 + R * Math.sin(a / 2);
    const y2 = 24 - R * Math.cos(a / 2);
    return `M24 24 L${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  });
</script>

<svelte:window onkeydown={onKey} />

<section class="receiver" class:live aria-label="R1155 receiver">
  <div class="fascia">
    <div class="eye" aria-hidden="true" style:--glow={live ? 0.35 + level * 0.65 + settling * 0.2 : 0}>
      <svg viewBox="0 0 48 48" width="48" height="48">
        <defs>
          <radialGradient id="phos" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#b9ffd2" />
            <stop offset="0.55" stop-color="var(--eye)" />
            <stop offset="1" stop-color="#1f6b3f" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="21" fill="#0d0b09" />
        <circle cx="24" cy="24" r="19" fill={live ? 'url(#phos)' : '#2a2f2a'} opacity={live ? 0.55 + level * 0.45 : 1} />
        <path d={wedge} fill="#0d0b09" opacity="0.92" />
        <circle cx="24" cy="24" r="5.5" fill="#0d0b09" />
      </svg>
    </div>
    <div class="readout" aria-live="off">
      <span class="label">Tuned</span>
      <span class="freq"><strong>{freq}</strong> kc/s {#if range === 'medium'}<span class="m">· {metres(freq)} m</span>{/if}</span>
      <span class="state" class:on={live}>{live ? (level > 0.86 ? 'Signal. Hold still.' : level > 0.3 ? 'Something there.' : 'Static.') : 'Set switched off'}</span>
    </div>
  </div>

  <div class="glasswrap">
    <svg
      bind:this={glass}
      class="glass"
      viewBox="0 0 600 176"
      role="slider"
      tabindex={live ? 0 : -1}
      aria-label="Tuning dial, {r.label.toLowerCase()} wave"
      aria-valuemin={r.min}
      aria-valuemax={r.max}
      aria-valuenow={freq}
      aria-valuetext="{freq} kilocycles"
      aria-disabled={!live}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (drag = null)}
    >
      <rect x="0" y="0" width="600" height="176" rx="10" class="bg" />
      {#each stations as st, i}
        <text x={X(st.freq)} y={i % 2 ? 40 : 22} class="station" text-anchor="middle">{st.name}</text>
      {/each}
      <line x1="24" x2="576" y1="96" y2="96" class="rule" />
      {#each scale as t}
        <line x1={X(t.f)} x2={X(t.f)} y1={t.major ? 76 : 86} y2="96" class="tick" />
        {#if t.major}<text x={X(t.f)} y="70" class="num" text-anchor="middle">{t.f}</text>{/if}
      {/each}
      {#each marks as m}
        <g class="pencil" class:heard={m.heard}>
          <line x1={X(m.f) - 2} x2={X(m.f) + 3} y1="110" y2="140" />
          {#if m.heard}<ellipse cx={X(m.f)} cy="125" rx="12" ry="19" />{/if}
        </g>
      {/each}
      <line x1={X(freq)} x2={X(freq)} y1="8" y2="168" class="needle" />
      <rect x="0" y="0" width="600" height="58" rx="10" class="sheen" />
    </svg>
  </div>

  <div class="controls">
    <div class="ranges" role="group" aria-label="Wave range">
      {#each RANGE_IDS as id}
        <button class="rk" aria-pressed={range === id} onclick={() => setRange(id)}>{ranges[id].label}</button>
      {/each}
    </div>
    <div class="fine" role="group" aria-label="Fine tuning">
      <button class="fk" onclick={() => nudge(-r.coarse / r.step)} aria-label="Down {r.coarse} kilocycles" disabled={!live}>«</button>
      <button class="fk" onclick={() => nudge(-1)} aria-label="Down {r.step} kilocycle" disabled={!live}>‹</button>
      <button class="fk" onclick={() => nudge(1)} aria-label="Up {r.step} kilocycle" disabled={!live}>›</button>
      <button class="fk" onclick={() => nudge(r.coarse / r.step)} aria-label="Up {r.coarse} kilocycles" disabled={!live}>»</button>
    </div>
  </div>
</section>

<style>
  .receiver {
    background: radial-gradient(120% 90% at 30% 0%, #2c231d, var(--bakelite) 60%);
    color: var(--enamel);
    border-radius: 14px;
    padding: 0.8rem 0.85rem 0.85rem;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 10px 30px rgba(0, 0, 0, 0.35);
  }
  .fascia {
    display: flex;
    align-items: center;
    gap: 0.8rem;
  }
  .eye {
    flex: none;
    filter: drop-shadow(0 0 calc(var(--glow) * 10px) rgba(99, 227, 145, calc(var(--glow) * 0.8)));
  }
  .readout {
    display: grid;
    line-height: 1.2;
  }
  .label {
    font-family: var(--engraved);
    font-size: 0.56rem;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    opacity: 0.75;
  }
  .freq {
    font-family: var(--type);
    font-size: 1.05rem;
  }
  .freq strong {
    font-size: 1.35rem;
    color: var(--lamp);
    font-weight: 700;
  }
  .m {
    opacity: 0.8;
    font-size: 0.9rem;
  }
  .state {
    font-family: var(--type);
    font-size: 0.8rem;
    opacity: 0.7;
  }
  .state.on {
    opacity: 1;
  }
  .glasswrap {
    margin: 0.65rem 0 0.6rem;
    border-radius: 10px;
    padding: 3px;
    background: #0d0b09;
  }
  .glass {
    display: block;
    width: 100%;
    height: auto;
    touch-action: none;
    cursor: ew-resize;
    border-radius: 8px;
  }
  .glass:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 3px;
  }
  .bg {
    fill: #3a2c1c;
    transition: fill 300ms;
  }
  .live .bg {
    fill: #f1c779;
  }
  .station {
    font-family: var(--engraved);
    font-size: 13px;
    letter-spacing: 1px;
    fill: #1d1713;
    opacity: 0.55;
  }
  .num {
    font-family: var(--type);
    font-size: 17px;
    font-weight: 700;
    fill: #1d1713;
    opacity: 0.85;
  }
  .rule,
  .tick {
    stroke: #1d1713;
    stroke-width: 1.6;
    opacity: 0.75;
  }
  .pencil line {
    stroke: #514a44;
    stroke-width: 3;
    stroke-linecap: round;
  }
  .pencil ellipse {
    fill: none;
    stroke: #514a44;
    stroke-width: 2;
  }
  .needle {
    stroke: var(--margin);
    stroke-width: 4;
  }
  .live .needle {
    stroke: #a3121a;
  }
  .sheen {
    fill: rgba(255, 255, 255, 0.07);
    pointer-events: none;
  }
  .controls {
    display: flex;
    justify-content: space-between;
    gap: 0.6rem;
    flex-wrap: wrap;
  }
  .ranges,
  .fine {
    display: flex;
    gap: 5px;
  }
  .rk,
  .fk {
    min-width: 44px;
    min-height: 44px;
    border: 0;
    border-radius: 4px;
    font-family: var(--engraved);
    font-size: 0.6rem;
    letter-spacing: 0.14em;
    color: var(--bakelite);
    background: linear-gradient(#efe6cf, #d9ceb0);
    box-shadow: 0 3px 0 #8f8466;
    cursor: pointer;
    transition: transform 70ms, box-shadow 70ms;
    padding: 0 0.6rem;
  }
  .fk {
    font-family: var(--type);
    font-size: 1.1rem;
    letter-spacing: 0;
  }
  .rk[aria-pressed='true'] {
    transform: translateY(3px);
    box-shadow: 0 0 0 #8f8466, inset 0 2px 3px rgba(0, 0, 0, 0.25);
    background: linear-gradient(#e2d6b6, #cfc2a0);
  }
  .rk:active,
  .fk:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: 0 0 0 #8f8466;
  }
  .fk:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .rk:focus-visible,
  .fk:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
</style>
