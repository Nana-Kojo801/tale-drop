<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<a class="logo" href={resolve('/')} aria-label="Tale Drop, home">
  <span class="mark" aria-hidden="true">
    <svg viewBox="0 0 32 32"><path d="M8 11l6 5-6 5" /><path d="M17 22h7" /></svg>
  </span>
  <span class="name">Tale Drop</span>
</a>

<style>
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    text-decoration: none;
    min-height: 44px;
  }
  .mark {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 0.55rem;
    background: var(--ink);
    display: grid;
    place-items: center;
  }
  .mark svg {
    width: 1.6rem;
    height: 1.6rem;
    fill: none;
    stroke: var(--bg);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .name {
    font-family: var(--mono);
    font-size: 1.3rem;
    font-weight: 500;
    letter-spacing: -0.01em;
  }
</style>
