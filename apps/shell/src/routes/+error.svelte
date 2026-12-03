<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
</script>

<svelte:head>
  <title>Not on the shelf · Tale Drop</title>
</svelte:head>

<section class="err">
  <p class="code">{page.status}</p>
  <h1>{page.status === 404 ? 'Nothing on this shelf.' : 'Something came apart.'}</h1>
  <p>
    {page.status === 404
      ? 'The page you asked for isn’t here. It may have moved, or the address has a typo.'
      : (page.error?.message ?? 'An unexpected error.')}
  </p>
  <p><a href={resolve('/')}>Back to the library</a></p>
</section>

<style>
  .err {
    padding: 2.5rem 0;
    max-width: 40ch;
  }
  .code {
    font-family: var(--mono);
    letter-spacing: 0.2em;
    color: var(--accent-text);
    margin: 0;
  }
  h1 {
    font-size: clamp(2rem, 8vw, 3rem);
    margin: 0.3rem 0 1rem;
    font-style: italic;
    font-weight: 400;
  }
</style>
