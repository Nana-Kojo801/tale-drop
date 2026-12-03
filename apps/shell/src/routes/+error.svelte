<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import Icon from '#lib/components/Icon.svelte';
</script>

<svelte:head>
  <title>Not found · Tale Drop</title>
</svelte:head>

<section class="err">
  <p class="code">&gt;_ {page.status}</p>
  <h1>{page.status === 404 ? 'Nothing on this shelf.' : 'Something came apart.'}</h1>
  <p>
    {page.status === 404
      ? 'That page isn’t here. It may have moved, or the address has a typo.'
      : (page.error?.message ?? 'An unexpected error.')}
  </p>
  <a class="home" href={resolve('/')}>Back home <Icon name="arrow" size={16} /></a>
</section>

<style>
  .err {
    padding: 3rem 0;
    max-width: 34rem;
  }
  .code {
    font-family: var(--mono);
    color: var(--muted);
    margin: 0;
  }
  h1 {
    font-family: var(--mono);
    font-size: clamp(1.8rem, 6vw, 2.6rem);
    letter-spacing: -0.03em;
    margin: 0.4rem 0 0.8rem;
  }
  p {
    color: var(--muted);
  }
  .home {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 48px;
    padding: 0 1.4rem;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    text-decoration: none;
  }
</style>
