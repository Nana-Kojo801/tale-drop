<script lang="ts">
  import { libraryHref } from '@taledrop/game-kit';
  let { error }: { error: unknown } = $props();
  const library = libraryHref(import.meta.env.BASE_URL);
  const message = $derived(error instanceof Error ? error.message : String(error));
</script>

<main class="err" role="alert">
  <div>
    <p class="over">Carrier lost</p>
    <h1>Something came loose.</h1>
    <p>The game hit a fault it couldn't recover from. Your log was saved at the last page you turned, so reloading should put you back where you were.</p>
    <details><summary>Technical detail</summary><code>{message}</code></details>
    <div class="actions">
      <button onclick={() => location.reload()}>Reload</button>
      <a href={library}>Tale Drop library</a>
    </div>
  </div>
</main>

<style>
  .err {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: 2rem 1.2rem;
    background: var(--bakelite);
    color: var(--enamel);
  }
  .err > div {
    max-width: 30rem;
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
    font-size: 2.2rem;
    margin: 0.2rem 0 0.8rem;
  }
  details {
    font-family: var(--type);
    font-size: 0.8rem;
    margin: 1rem 0;
    opacity: 0.85;
  }
  summary {
    min-height: 44px;
    cursor: pointer;
  }
  .actions {
    display: flex;
    gap: 0.6rem;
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
  button {
    background: var(--lamp);
    color: var(--bakelite);
    border-color: var(--lamp);
  }
</style>
