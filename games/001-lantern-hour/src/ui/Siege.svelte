<script lang="ts">
  // The boarding, drawn as an engineer's schematic of the control tower,
  // with the crew as stamped tokens assigned to posts each half hour.
  import type { AudioEngine } from '@taledrop/audio';
  import type { Game } from '../game/game.svelte.ts';
  import {
    DOORS,
    clockAt,
    crewStats,
    defenceAt,
    doorOpen,
    exactIntel,
    mainThrust,
    siegeConfig,
    tendLimit,
    appealNeeded,
    type Assignment,
    type CrewId,
    type DoorId,
    type PostId,
    type TurnEvent,
  } from '../siege/rules.ts';
  import { sfx } from '../audio/music.ts';
  import Icon from './Icon.svelte';

  let { game, audio }: { game: Game; audio: AudioEngine } = $props();

  const s = $derived(game.siege!);
  const prep = $derived(game.prep);
  const cfg = siegeConfig;
  const POST_LABEL: Record<PostId, string> = { west: 'West door', north: 'North door', hatch: 'Roof hatch', generator: 'Generator', mic: 'Microphone' };
  const NAMES: Record<CrewId, string> = { win: 'Win', dorrie: 'Dorrie', lenny: 'Lenny', gordon: 'Gordon', cosmo: 'Cosmo' };

  let assign = $state<Assignment>({});
  let lastTurnSeen = -1;
  $effect(() => {
    // New turn: keep last turn's posts where they're still legal.
    if (s && s.turn !== lastTurnSeen) {
      lastTurnSeen = s.turn;
      const next: Assignment = {};
      for (const id of prep.crew) {
        const p = assign[id] ?? null;
        next[id] = p && (p === 'generator' || p === 'mic' || doorOpen(p as DoorId, s.turn)) ? p : null;
      }
      if (s.turn === 1 && Object.values(next).every((v) => !v)) {
        // Teach by doing: suggest the obvious first move.
        next.win = 'west';
        next.dorrie = 'west';
      }
      assign = next;
    }
  });

  const exact = $derived(exactIntel(s));
  const thrust = $derived(mainThrust(s));
  const defence = $derived(Object.fromEntries(DOORS.map((d) => [d, defenceAt(d, assign, prep, s.genUp)])) as Record<DoorId, number>);
  const genLeft = $derived(tendLimit(prep) - s.sinceTended);
  const need = $derived(appealNeeded(prep));
  const appealPossible = $derived(prep.transmitterLive);
  const lastEvents = $derived(s.history.length ? s.history[s.history.length - 1] : []);

  function set(id: CrewId, post: PostId | null) {
    assign = { ...assign, [id]: post };
    audio.sfx(sfx.key);
  }

  function commit() {
    game.siegeTurn($state.snapshot(assign) as Assignment);
    const ev = game.siege!.history[game.siege!.history.length - 1] ?? [];
    if (ev.some((e) => e.kind === 'breach')) audio.sfx(sfx.failure);
    else if (ev.some((e) => e.kind === 'appeal-complete' || e.kind === 'fleet' || e.kind === 'rout' || e.kind === 'dawn')) audio.sfx(sfx.success);
    else if (ev.some((e) => e.kind === 'damaged')) audio.sfx(sfx.damage);
    else if (ev.some((e) => e.kind === 'repelled')) audio.sfx(sfx.repelled);
  }

  function describe(e: TurnEvent): string {
    const door = e.door ? POST_LABEL[e.door] : '';
    switch (e.kind) {
      case 'repelled':
        return `${door}: ${e.men} ${e.men === 1 ? 'man' : 'men'} against ${e.defence}. Thrown back.${e.amount === 2 ? ' They didn’t like that at all.' : ''}`;
      case 'damaged':
        return `${door}: ${e.men} against ${e.defence}. The door gives ${e.amount === 2 ? 'badly' : 'a little'}.`;
      case 'breach':
        return `${door}: the door is through.`;
      case 'generator-down':
        return 'The generator coughs and dies. Floodlights out.';
      case 'generator-up':
        return 'The generator catches. Lights.';
      case 'appeal':
        return `On the air: the appeal goes out (${s.appeal} of ${need}).`;
      case 'appeal-complete':
        return 'Someone on the shore has heard. The boats are putting out.';
      case 'cosmo':
        return 'Cosmo Dane is on the air, live, for the first time in five days.';
      case 'fleet':
        return 'Lights on the water. The Leigh boats are here.';
      case 'rout':
        return 'They’ve had enough. Back down the ladder.';
      case 'dawn':
        return 'The tide has turned. Their boat can’t lie alongside.';
    }
  }

  const outcomeText = $derived(
    s.outcome === 'fell'
      ? 'The door went.'
      : s.endReason === 'fleet'
        ? 'The boats came.'
        : s.endReason === 'rout'
          ? 'They gave up.'
          : 'Dawn, and the tide.',
  );
</script>

<section class="siege" aria-label="The boarding">
  <header class="head">
    <div class="clock">
      <span class="t">{clockAt(s.turn)}</span>
      <span class="sub">Half hour {s.turn} of {cfg.turns}</span>
    </div>
    <dl class="gauges">
      <div><dt>Their nerve</dt><dd><span class="pips" aria-label="{s.morale} of {cfg.boarders.morale}">{#each Array(cfg.boarders.morale) as _, i}<i class:on={i < s.morale}></i>{/each}</span></dd></div>
      <div><dt>Generator</dt><dd class:warn={!s.genUp || genLeft <= 1}>{s.genUp ? (genLeft <= 1 ? 'needs tending now' : `good for ${genLeft} more`) : 'stopped'}</dd></div>
      <div>
        <dt>Appeal</dt>
        <dd>
          {#if !appealPossible}transmitter dead{:else if s.fleetEta !== null}boats in {s.fleetEta} half {s.fleetEta === 1 ? 'hour' : 'hours'}{:else}{s.appeal} of {need}{/if}
        </dd>
      </div>
    </dl>
  </header>

  <svg class="plan" viewBox="0 0 360 220" role="img" aria-label="Plan of the control tower: {DOORS.map((d) => `${POST_LABEL[d]}, ${exact ? s.plan[d] : d === thrust ? 'most of them' : 'unknown'} pushing, defence ${defence[d]}, damage ${s.damage[d]} of ${cfg.breachAt}`).join('; ')}">
    <defs>
      <pattern id="hatchfill" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#1c2833" stroke-width="0.6" opacity="0.25" />
      </pattern>
    </defs>
    <rect x="90" y="50" width="180" height="130" class="wall" />
    <rect x="90" y="50" width="180" height="130" fill="url(#hatchfill)" />
    <text x="180" y="120" class="room" text-anchor="middle">TRANSMITTER</text>
    <text x="180" y="134" class="room small" text-anchor="middle">ROOM</text>
    <!-- West door -->
    <g class="door" class:shut={!doorOpen('west', s.turn)}>
      <line x1="90" y1="100" x2="90" y2="130" class="gap" />
      <text x="40" y="96" class="dl" text-anchor="middle">WEST</text>
      <text x="40" y="122" class="men" text-anchor="middle">{exact ? s.plan.west : thrust === 'west' ? '!!' : '?'}</text>
      <text x="116" y="120" class="def" text-anchor="middle">{defence.west}</text>
      <g transform="translate(26 132)">{#each Array(cfg.breachAt) as _, i}<rect x={i * 10} y="0" width="8" height="8" class:hit={i < s.damage.west} class="dmg" />{/each}</g>
    </g>
    <!-- North door -->
    <g class="door" class:shut={!doorOpen('north', s.turn)}>
      <line x1="165" y1="50" x2="195" y2="50" class="gap" />
      <text x="180" y="18" class="dl" text-anchor="middle">NORTH</text>
      <text x="180" y="40" class="men" text-anchor="middle">{exact ? s.plan.north : thrust === 'north' ? '!!' : '?'}</text>
      <text x="180" y="72" class="def" text-anchor="middle">{defence.north}</text>
      <g transform="translate(215 30)">{#each Array(cfg.breachAt) as _, i}<rect x={i * 10} y="0" width="8" height="8" class:hit={i < s.damage.north} class="dmg" />{/each}</g>
    </g>
    <!-- Roof hatch -->
    <g class="door" class:shut={!doorOpen('hatch', s.turn)}>
      <rect x="235" y="62" width="22" height="22" class="hatch" />
      <text x="318" y="62" class="dl" text-anchor="middle">HATCH</text>
      <text x="318" y="86" class="men" text-anchor="middle">{doorOpen('hatch', s.turn) ? (exact ? s.plan.hatch : thrust === 'hatch' ? '!!' : '?') : '–'}</text>
      <text x="246" y="100" class="def" text-anchor="middle">{doorOpen('hatch', s.turn) ? defence.hatch : ''}</text>
      <g transform="translate(303 96)">{#each Array(cfg.breachAt) as _, i}<rect x={i * 10} y="0" width="8" height="8" class:hit={i < s.damage.hatch} class="dmg" />{/each}</g>
    </g>
    <text x="180" y="204" class="intel" text-anchor="middle">{exact ? 'Floodlights on: you can count them.' : `Dark. Most of them are at the ${POST_LABEL[thrust].toLowerCase()}.`}</text>
  </svg>
  <p class="key-note">Big numbers outside: men pushing. Small numbers inside: your defence as placed. Three marks and a door is through.</p>

  {#if !s.outcome}
    <div class="crew">
      {#each prep.crew as id (id)}
        {@const st = crewStats(id)}
        <fieldset class="row">
          <legend><span class="token">{NAMES[id]}</span><span class="stats">strength {st.strength} · voice {st.voice}</span></legend>
          <div class="posts">
            {#each ['west', 'north', 'hatch', 'generator', 'mic'] as const as p}
              {@const closed = (p === 'west' || p === 'north' || p === 'hatch') && !doorOpen(p, s.turn)}
              <button class="post" aria-pressed={assign[id] === p} disabled={closed} onclick={() => set(id, p)} title={POST_LABEL[p]}>
                <Icon name={p === 'generator' ? 'generator' : p === 'mic' ? 'mic' : 'door'} size={18} />
                <span>{p === 'west' ? 'West' : p === 'north' ? 'North' : p === 'hatch' ? 'Hatch' : p === 'generator' ? 'Gen.' : 'Mic'}</span>
              </button>
            {/each}
            <button class="post rest" aria-pressed={!assign[id]} onclick={() => set(id, null)}>Rest</button>
          </div>
        </fieldset>
      {/each}
    </div>
    <button class="commit" onclick={commit}>Hold for half an hour</button>
  {/if}

  {#if lastEvents.length}
    <ol class="events" aria-live="polite">
      {#each lastEvents as e}<li class={e.kind}>{describe(e)}</li>{/each}
    </ol>
  {/if}

  {#if s.outcome}
    <div class="outcome" class:fell={s.outcome === 'fell'}>
      <p class="big">{outcomeText}</p>
      <button class="commit" onclick={() => game.finishSiege()}>Go on</button>
    </div>
  {/if}
</section>

<style>
  .siege {
    margin-top: 1rem;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem 1.4rem;
    align-items: end;
    justify-content: space-between;
    border-bottom: 1.5px solid var(--ink);
    padding-bottom: 0.6rem;
  }
  .clock .t {
    display: block;
    font-family: var(--type);
    font-weight: 700;
    font-size: 2rem;
    color: var(--margin);
    line-height: 1;
  }
  .clock .sub,
  dt {
    font-family: var(--type);
    font-size: 0.78rem;
  }
  .gauges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.2rem;
    margin: 0;
  }
  dd {
    margin: 0;
    font-size: 0.92rem;
  }
  dd.warn {
    color: var(--margin);
    font-weight: 600;
  }
  .pips {
    display: inline-flex;
    gap: 3px;
  }
  .pips i {
    width: 8px;
    height: 12px;
    border: 1.2px solid var(--ink);
    display: block;
  }
  .pips i.on {
    background: var(--ink);
  }
  .plan {
    display: block;
    width: 100%;
    max-width: 30rem;
    margin: 0.8rem auto 0;
    font-family: var(--type);
  }
  .wall {
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
  }
  .gap {
    stroke: var(--foolscap);
    stroke-width: 5;
  }
  .room {
    font-family: var(--engraved);
    font-size: 10px;
    letter-spacing: 2px;
    fill: var(--ink);
    opacity: 0.55;
  }
  .room.small {
    font-size: 8px;
  }
  .dl {
    font-family: var(--engraved);
    font-size: 9px;
    letter-spacing: 1.5px;
    fill: var(--ink);
  }
  .men {
    font-size: 22px;
    font-weight: 700;
    fill: var(--margin);
  }
  .def {
    font-size: 14px;
    fill: var(--ink);
  }
  .dmg {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.2;
  }
  .dmg.hit {
    fill: var(--margin);
    stroke: var(--margin);
  }
  .hatch {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.6;
    stroke-dasharray: 3 2;
  }
  .door.shut {
    opacity: 0.35;
  }
  .intel {
    font-size: 11px;
    fill: var(--ink);
  }
  .key-note {
    font-family: var(--type);
    font-size: 0.78rem;
    text-align: center;
    margin: 0.2rem 0 1rem;
  }
  .crew {
    display: grid;
    gap: 0.6rem;
  }
  .row {
    border: 0;
    border-top: 1px solid rgba(28, 40, 51, 0.25);
    margin: 0;
    padding: 0.6rem 0 0;
  }
  legend {
    display: flex;
    gap: 0.6rem;
    align-items: baseline;
    padding: 0;
    margin-bottom: 0.4rem;
  }
  .token {
    font-family: var(--engraved);
    font-size: 0.7rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    border: 1.5px solid var(--margin);
    color: var(--margin);
    padding: 0.2rem 0.5rem 0.15rem;
    border-radius: 3px;
    transform: rotate(-2deg);
    display: inline-block;
  }
  .stats {
    font-family: var(--type);
    font-size: 0.78rem;
  }
  .posts {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px;
  }
  .post {
    display: grid;
    place-items: center;
    gap: 1px;
    min-height: 48px;
    padding: 0.25rem 0;
    font-family: var(--type);
    font-size: 0.72rem;
    color: var(--ink);
    background: transparent;
    border: 1.3px solid rgba(28, 40, 51, 0.45);
    border-radius: 4px;
    cursor: pointer;
  }
  .post[aria-pressed='true'] {
    background: var(--ink);
    color: var(--foolscap);
    border-color: var(--ink);
  }
  .post:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .post:focus-visible,
  .commit:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
  .rest {
    font-size: 0.75rem;
  }
  .commit {
    display: block;
    width: 100%;
    min-height: 54px;
    margin-top: 1rem;
    font-family: var(--engraved);
    letter-spacing: 0.16em;
    font-size: 0.78rem;
    text-transform: uppercase;
    color: var(--enamel);
    background: var(--bakelite);
    border: 0;
    border-radius: 6px;
    box-shadow: 0 4px 0 #000;
    cursor: pointer;
    transition: transform 70ms, box-shadow 70ms;
  }
  .commit:active {
    transform: translateY(4px);
    box-shadow: 0 0 0 #000;
  }
  .events {
    list-style: none;
    padding: 0.8rem 0 0;
    margin: 1rem 0 0;
    border-top: 1px dashed rgba(28, 40, 51, 0.4);
    font-family: var(--type);
    font-size: 0.9rem;
    display: grid;
    gap: 0.3rem;
  }
  .events .damaged,
  .events .breach,
  .events .generator-down {
    color: var(--margin);
  }
  .outcome {
    margin-top: 1rem;
    text-align: center;
  }
  .big {
    font-family: var(--type);
    font-size: 1.5rem;
    font-weight: 700;
    margin: 0.6rem 0 0;
  }
  .outcome.fell .big {
    color: var(--margin);
  }
</style>
