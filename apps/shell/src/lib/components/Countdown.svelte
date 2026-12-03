<script lang="ts">
  import { onMount } from 'svelte';
  import { schedule, splitDuration } from '#lib/schedule';

  const at = schedule.nextDropAt;
  let now = $state<number | null>(null);

  onMount(() => {
    if (at === null) return;
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(id);
  });

  const left = $derived(at !== null && now !== null ? splitDuration(at - now) : null);
  const arrived = $derived(at !== null && now !== null && at - now <= 0);
  const dateLabel =
    at === null
      ? ''
      : new Date(at).toLocaleString('en-GB', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'UTC',
          timeZoneName: 'short',
        });
  const two = (n: number) => String(n).padStart(2, '0');
  // Second hand angle on the postmark, so the stamp itself keeps time.
  const angle = $derived(left ? (60 - left.seconds) * 6 : 0);
</script>

<section class="slip" aria-labelledby="next-heading">
  <svg class="mark" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <path id="ring" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
    </defs>
    <circle cx="60" cy="60" r="56" class="edge" />
    <circle cx="60" cy="60" r="37" class="edge thin" />
    <text class="ringtext"><textPath href="#ring" startOffset="0">TALE DROP · NEXT DELIVERY · {at === null ? 'IN THE WRITING' : 'WEEKLY POST'} ·</textPath></text>
    {#if at === null}
      <g class="nib" transform="translate(60 60)">
        <path d="M0 -20 L9 2 L0 20 L-9 2 Z" />
        <line x1="0" y1="-6" x2="0" y2="20" />
        <circle cx="0" cy="-2" r="2.4" />
      </g>
    {:else}
      <text x="60" y="66" class="days">{left ? left.days : '–'}</text>
      <text x="60" y="80" class="dayslabel">{left && left.days === 1 ? 'DAY' : 'DAYS'}</text>
      <line class="hand" x1="60" y1="60" x2="60" y2="27" transform="rotate({angle} 60 60)" />
    {/if}
  </svg>

  <div class="words">
    <h2 id="next-heading" class="label">Next drop</h2>
    {#if at === null}
      <p class="state">The next game is being written.</p>
      <p class="note">There is no date yet, and no fake clock. When one is set, it will appear here.</p>
    {:else if arrived}
      <p class="state">It should be on the shelf now.</p>
      <p class="note">Reload the page if it hasn't appeared yet.</p>
    {:else}
      <p class="state"><time datetime={new Date(at).toISOString()}>{dateLabel}</time></p>
      <p class="clock" aria-live="off">
        {#if left}
          <span>{two(left.hours)}</span><i>h</i>
          <span>{two(left.minutes)}</span><i>m</i>
          <span>{two(left.seconds)}</span><i>s</i>
        {:else}
          <span>--</span><i>h</i> <span>--</span><i>m</i> <span>--</span><i>s</i>
        {/if}
      </p>
    {/if}
  </div>
</section>

<style>
  .slip {
    display: grid;
    grid-template-columns: 6.5rem 1fr;
    gap: 1.1rem;
    align-items: center;
    padding: 1.1rem 0;
    border-top: 1px solid var(--rule);
    border-bottom: 1px solid var(--rule);
  }
  .mark {
    width: 6.5rem;
    height: 6.5rem;
    transform: rotate(-8deg);
    color: var(--accent);
  }
  .edge {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  .edge.thin {
    stroke-width: 0.8;
  }
  .ringtext {
    font-family: var(--mono);
    font-size: 8.4px;
    letter-spacing: 0.16em;
    fill: currentColor;
  }
  .days {
    font-family: var(--serif);
    font-size: 30px;
    font-weight: 500;
    text-anchor: middle;
    fill: var(--ink);
    font-variant-numeric: lining-nums;
  }
  .dayslabel {
    font-family: var(--mono);
    font-size: 6.5px;
    letter-spacing: 0.2em;
    text-anchor: middle;
    fill: currentColor;
  }
  .hand {
    stroke: currentColor;
    stroke-width: 1;
    opacity: 0.5;
  }
  .nib path {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.6;
  }
  .nib line {
    stroke: var(--ink);
    stroke-width: 1.2;
  }
  .nib circle {
    fill: var(--ink);
  }
  .label {
    font-family: var(--mono);
    font-size: 0.75rem;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--accent-text);
    margin: 0 0 0.3rem;
  }
  .state {
    font-size: 1.25rem;
    line-height: 1.3;
    margin: 0;
    font-variation-settings: 'opsz' 30;
  }
  .note {
    color: var(--muted);
    font-size: 0.95rem;
    margin: 0.35rem 0 0;
    max-width: 34ch;
  }
  .clock {
    font-family: var(--mono);
    font-size: 1.4rem;
    margin: 0.3rem 0 0;
    font-variant-numeric: tabular-nums;
  }
  .clock i {
    font-style: normal;
    font-size: 0.75rem;
    color: var(--muted);
    margin: 0 0.5rem 0 0.1rem;
  }
  @media (min-width: 720px) {
    .slip {
      grid-template-columns: 8rem 1fr;
    }
    .mark {
      width: 8rem;
      height: 8rem;
    }
  }
</style>
