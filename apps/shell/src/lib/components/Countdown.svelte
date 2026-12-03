<script lang="ts">
  import { onMount } from 'svelte';
  import { schedule, splitDuration } from '#lib/schedule';
  import Icon from './Icon.svelte';

  const at = schedule.nextDropAt;
  const next = schedule.next;
  let now = $state<number | null>(null);

  onMount(() => {
    if (at === null) return;
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(id);
  });

  const left = $derived(at !== null && now !== null ? splitDuration(at - now) : null);
  const arrived = $derived(at !== null && now !== null && at - now <= 0);
  const two = (n: number) => String(n).padStart(2, '0');
  const units = $derived(
    left
      ? [
          [two(left.days), 'Days'],
          [two(left.hours), 'Hours'],
          [two(left.minutes), 'Minutes'],
          [two(left.seconds), 'Seconds'],
        ]
      : [
          ['--', 'Days'],
          ['--', 'Hours'],
          ['--', 'Minutes'],
          ['--', 'Seconds'],
        ],
  );
  const dateLabel =
    at === null
      ? ''
      : new Date(at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' });
</script>

<section class="panel" aria-labelledby="next-label">
  <div class="clock">
    <span class="glass"><Icon name="hourglass" size={38} /></span>
    <div>
      <h2 id="next-label" class="label">Next adventure in</h2>
      {#if at === null}
        <p class="writing">Being written<span class="caret" aria-hidden="true">_</span></p>
        <p class="sub">No date yet, and no pretend clock. It starts here when there is one.</p>
      {:else if arrived}
        <p class="writing">Any moment now</p>
        <p class="sub">Reload the page if it hasn't arrived.</p>
      {:else}
        <p class="digits" role="timer" aria-label="Arrives {dateLabel}">
          {#each units as [n, u], i}
            {#if i > 0}<span class="sep" aria-hidden="true">:</span>{/if}
            <span class="unit"><span class="n">{n}</span><span class="u">{u}</span></span>
          {/each}
        </p>
      {/if}
    </div>
  </div>
  <div class="teaser">
    <span class="spark"><Icon name="spark" size={20} /></span>
    <div>
      {#if next}
        <p class="t-title">{next.title}</p>
        <p class="t-text">{next.teaser}</p>
      {:else}
        <p class="t-title">Title under wraps</p>
        <p class="t-text">A new game every {schedule.cadence === 'weekly' ? 'week' : schedule.cadence}. Its name arrives with it.</p>
      {/if}
    </div>
  </div>
</section>

<style>
  .panel {
    display: grid;
    gap: 1rem;
  }
  .clock,
  .teaser {
    display: flex;
    align-items: center;
    gap: 1.1rem;
    background: var(--panel);
    border-radius: 1.1rem;
    padding: 1.2rem 1.3rem;
  }
  .glass {
    display: grid;
    place-items: center;
    width: 3rem;
  }
  .label {
    font-family: var(--mono);
    font-size: 0.78rem;
    font-weight: 400;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
    margin: 0 0 0.35rem;
  }
  .digits {
    display: flex;
    align-items: flex-start;
    margin: 0;
    font-family: var(--mono);
  }
  .unit {
    display: grid;
    justify-items: center;
    min-width: 2.7rem;
  }
  .n {
    font-size: 1.85rem;
    font-weight: 500;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .u {
    font-family: var(--sans);
    font-size: 0.72rem;
    color: var(--muted);
    margin-top: 0.15rem;
  }
  .sep {
    font-size: 1.6rem;
    line-height: 1.2;
    padding: 0 0.15rem;
  }
  .writing {
    font-family: var(--mono);
    font-size: 1.6rem;
    font-weight: 500;
    margin: 0;
    line-height: 1.15;
  }
  .caret {
    animation: blink 1.1s steps(1) infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
  .sub {
    margin: 0.35rem 0 0;
    color: var(--muted);
    font-size: 0.9rem;
    max-width: 34ch;
  }
  .spark {
    display: grid;
    place-items: center;
  }
  .teaser {
    align-items: flex-start;
  }
  .t-title {
    font-weight: 600;
    font-size: 1.05rem;
    margin: 0 0 0.15rem;
  }
  .t-text {
    margin: 0;
    color: var(--muted);
    font-size: 0.92rem;
  }
  @media (min-width: 900px) {
    .panel {
      grid-template-columns: auto 1fr;
      gap: 0;
      background: var(--panel);
      border-radius: 1.25rem;
      padding: 1.6rem 2rem;
      align-items: center;
    }
    .clock,
    .teaser {
      background: none;
      padding: 0;
      border-radius: 0;
    }
    .clock {
      padding-right: 2.5rem;
      gap: 2rem;
    }
    .teaser {
      border-left: 1.5px solid var(--line-strong);
      padding: 0.6rem 0 0.6rem 2.5rem;
    }
    .n {
      font-size: 2.4rem;
    }
    .unit {
      min-width: 4.5rem;
    }
    .sep {
      font-size: 2.1rem;
      padding: 0 0.3rem;
    }
    .writing {
      font-size: 2.1rem;
    }
  }
</style>
