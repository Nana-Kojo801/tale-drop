<script lang="ts">
  import { libraryHref } from '@taledrop/game-kit';
  let { onback }: { onback: () => void } = $props();
  const library = libraryHref(import.meta.env.BASE_URL);
</script>

<main class="credits">
  <div class="roll">
    <p class="over">Radio Halcyon, 227 metres, closing down</p>
    <h1>The Lantern Hour</h1>
    <p>Tale Drop No. 001.</p>
    <dl>
      <dt>Story, design, code and score</dt>
      <dd>Written for Tale Drop. The music is not a recording: it is composed in code and played live by your browser.</dd>
      <dt>Type</dt>
      <dd>Literata by TypeTogether, Courier Prime by Alan Dague-Greene, Michroma by Vernon Adams. All under the SIL Open Font License.</dd>
      <dt>History</dt>
      <dd>Black Deep Fort, Radio Halcyon, Radio Caravel, the Kittiwake and everyone aboard them are invented. The wartime sea forts of the Thames Estuary were real, and so were the pirate stations that broadcast from them between 1964 and 1967, until the Marine Broadcasting Offences Act came into force on 15 August 1967.</dd>
      <dt>For</dt>
      <dd>Everyone who was awake at three in the morning, listening.</dd>
    </dl>
    <div class="actions">
      <button onclick={onback}>Back</button>
      <a href={library}>Tale Drop library</a>
    </div>
  </div>
</main>

<style>
  .credits {
    min-height: 100dvh;
    background: var(--bakelite);
    color: var(--enamel);
    display: grid;
    place-items: center;
    padding: 2.5rem 1.2rem;
  }
  .roll {
    max-width: 32rem;
    text-align: center;
  }
  .over {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--lamp);
  }
  h1 {
    font-family: var(--text);
    font-size: 2.6rem;
    margin: 0.3rem 0;
  }
  dl {
    margin: 2rem 0;
  }
  dt {
    font-family: var(--engraved);
    font-size: 0.6rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--lamp);
    margin-top: 1.4rem;
  }
  dd {
    margin: 0.4rem 0 0;
  }
  .actions {
    display: flex;
    gap: 0.6rem;
    justify-content: center;
    flex-wrap: wrap;
  }
  button,
  a {
    display: inline-flex;
    align-items: center;
    min-height: 48px;
    padding: 0 1.2rem;
    border: 1.5px solid rgba(235, 226, 204, 0.5);
    border-radius: 6px;
    background: none;
    color: var(--enamel);
    font-family: var(--engraved);
    font-size: 0.66rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    text-decoration: none;
    cursor: pointer;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
</style>
