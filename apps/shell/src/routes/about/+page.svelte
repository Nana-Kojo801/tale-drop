<script lang="ts">
  import { resolve } from '$app/paths';
  import { schedule } from '#lib/schedule';
</script>

<svelte:head>
  <title>About · Tale Drop</title>
  <meta name="description" content="What Tale Drop is, how saves work, and how often a new game arrives." />
</svelte:head>

<article class="about">
  <h1>About the shelf</h1>

  <section>
    <h2>What this is</h2>
    <p>
      Tale Drop puts one new text adventure on the shelf every week. Each is a complete game, an hour or two long,
      with its own story, its own way of playing, its own interface and a score generated live in your browser.
    </p>
    <p>
      They descend from the old typed-command adventures, minus the guessing. You never have to find the right verb;
      you read, you decide, you work things out. Most of each game is words. The rest is there to serve them.
    </p>
  </section>

  <section>
    <h2>How saves work</h2>
    <p>
      Every game saves as you play, in this browser and nowhere else. There are no accounts and nothing is sent anywhere.
      Clearing your browser's site data clears your progress. A different browser or device starts fresh.
    </p>
    <p>
      When you finish a game, it remembers how it ended. A later game may notice that and pick up the thread.
      Each one also plays perfectly well on its own.
    </p>
  </section>

  <section>
    <h2>How often</h2>
    <p>
      {#if schedule.nextDropAt === null}
        The plan is {schedule.cadence}. Right now the next game is being written, so there's no date on the
        <a href={resolve('/')}>library</a> page yet. One will appear there when it's ready.
      {:else}
        A new game arrives {schedule.cadence}. The countdown on the <a href={resolve('/')}>library</a> page shows
        when the next one lands.
      {/if}
    </p>
  </section>

  <section>
    <h2>Playing well</h2>
    <p>
      Play on a phone or a computer. Headphones help. Sound starts the first time you tap or press a key, and every
      game has a mute switch. Number keys pick choices on a keyboard.
    </p>
  </section>
</article>

<style>
  .about {
    max-width: var(--measure);
    padding: 1.8rem 0 1rem;
  }
  h1 {
    font-size: clamp(2.3rem, 10vw, 3.6rem);
    margin: 0 0 1.4rem;
    font-style: italic;
    font-weight: 400;
    font-variation-settings: 'opsz' 72;
  }
  section {
    border-top: 1px solid var(--rule);
    padding-top: 0.9rem;
    margin-bottom: 1.6rem;
  }
  h2 {
    font-family: var(--mono);
    font-size: 0.75rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--accent-text);
    font-weight: 500;
    margin: 0 0 0.6rem;
  }
  p {
    margin: 0 0 0.9rem;
  }
</style>
