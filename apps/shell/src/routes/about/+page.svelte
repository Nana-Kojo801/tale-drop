<script lang="ts">
  import { resolve } from '$app/paths';
  import { schedule } from '#lib/schedule';
</script>

<svelte:head>
  <title>About · Tale Drop</title>
  <meta name="description" content="What Tale Drop is, how saves work, and how often a new adventure arrives." />
</svelte:head>

<article class="about">
  <h1>About Tale Drop</h1>
  <p class="lede">One new, complete text adventure every week. Each has its own story, its own way of playing, its own interface and a score generated live in your browser.</p>

  <section>
    <h2>What it is</h2>
    <p>
      These descend from the old typed-command adventures, minus the guessing. You never hunt for the right verb: you read,
      you decide, you work things out. Each game runs about an hour or two, and most have several endings worth going back for.
    </p>
  </section>

  <section>
    <h2>How saves work</h2>
    <p>
      Games save as you play, in this browser and nowhere else. There are no accounts and nothing is sent anywhere. Clearing
      your browser's site data clears your progress, and another browser or device starts fresh.
    </p>
    <p>
      When you finish a game it remembers how it ended. A later game may notice and pick up the thread; every game also plays
      perfectly well on its own.
    </p>
  </section>

  <section>
    <h2>How often</h2>
    <p>
      {#if schedule.nextDropAt === null}
        The plan is {schedule.cadence}. Right now the next adventure is being written, so the clock on the
        <a href={resolve('/')}>home page</a> hasn't started yet.
      {:else}
        A new adventure arrives {schedule.cadence}. The countdown on the <a href={resolve('/')}>home page</a> shows when the next one lands.
      {/if}
    </p>
  </section>

  <section>
    <h2>Playing well</h2>
    <p>Phone or computer, both work. Headphones help. Sound starts on your first tap or key press, and every game has a mute switch. On a keyboard, number keys pick choices.</p>
  </section>
</article>

<style>
  .about {
    max-width: 42rem;
    padding: 2.2rem 0 0.5rem;
  }
  h1 {
    font-family: var(--mono);
    font-size: clamp(2rem, 7vw, 2.8rem);
    letter-spacing: -0.03em;
    margin: 0 0 0.8rem;
  }
  .lede {
    font-size: 1.15rem;
    color: var(--muted);
    margin: 0 0 1.8rem;
  }
  section {
    background: var(--panel);
    border-radius: 1.1rem;
    padding: 1.1rem 1.3rem 0.4rem;
    margin-bottom: 1rem;
  }
  h2 {
    font-family: var(--mono);
    font-size: 1rem;
    font-weight: 600;
    margin: 0 0 0.5rem;
  }
  p {
    margin: 0 0 0.8rem;
  }
</style>
