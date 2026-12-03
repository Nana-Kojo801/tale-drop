<script lang="ts">
  import '@fontsource-variable/jetbrains-mono/wght.css';
  import '@fontsource-variable/jetbrains-mono/wght-italic.css';
  import '@fontsource-variable/inter/opsz.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Logo from '#lib/components/Logo.svelte';
  import ThemeToggle from '#lib/components/ThemeToggle.svelte';

  let { children } = $props();
  const route = $derived(page.route.id);
</script>

<a class="skip" href="#main">Skip to content</a>

<header class="top">
  <div class="bar">
    <Logo />
    <nav aria-label="Site">
      <a href={resolve('/library')} aria-current={route === '/library' ? 'page' : undefined}>Library</a>
      <a href={resolve('/about')} aria-current={route === '/about' ? 'page' : undefined}>About</a>
      <ThemeToggle />
    </nav>
  </div>
</header>

<main id="main">
  {@render children()}
</main>

<footer class="foot">
  <div class="bar">
    <p>Saves live in your browser only. No accounts, no tracking.</p>
    <p class="mono">A new text adventure, every week.</p>
  </div>
</footer>

<style>
  :global(:root) {
    --mono: 'JetBrains Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace;
    --sans: 'Inter Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
    --wrap: 72rem;
    --gutter: clamp(1.1rem, 4vw, 2.5rem);
  }
  :global(:root),
  :global([data-theme='light']) {
    --bg: #f2f2f2;
    --card: #f8f8f8;
    --panel: #e5e5e5;
    --panel-hover: #dadada;
    --ink: #111111;
    --ink-hover: #2e2e2e;
    --muted: #555555;
    --line: #dddddd;
    --line-strong: #c4c4c4;
    color-scheme: light;
  }
  :global([data-theme='dark']) {
    --bg: #111111;
    --card: #171717;
    --panel: #1f1f1f;
    --panel-hover: #2a2a2a;
    --ink: #f0f0f0;
    --ink-hover: #d6d6d6;
    --muted: #a3a3a3;
    --line: #262626;
    --line-strong: #3a3a3a;
    color-scheme: dark;
  }
  :global(*, *::before, *::after) {
    box-sizing: border-box;
  }
  :global(html) {
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }
  :global(body) {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: var(--sans);
    font-size: 1.0625rem;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
  }
  :global(a) {
    color: inherit;
  }
  :global(:focus-visible) {
    outline: 2px solid var(--ink);
    outline-offset: 3px;
    border-radius: 6px;
  }
  :global(h1, h2, h3) {
    line-height: 1.15;
  }
  @media (prefers-reduced-motion: reduce) {
    :global(*, *::before, *::after) {
      animation: none !important;
      transition-duration: 0.01ms !important;
    }
  }
  .skip {
    position: absolute;
    left: -999px;
    top: 0.5rem;
    z-index: 10;
    background: var(--ink);
    color: var(--bg);
    padding: 0.6rem 0.9rem;
    border-radius: 999px;
  }
  .skip:focus {
    left: 0.5rem;
  }
  .bar {
    max-width: var(--wrap);
    margin: 0 auto;
    padding: 0 var(--gutter);
  }
  .top {
    border-bottom: 1px solid var(--line);
  }
  .top .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 4.6rem;
  }
  nav {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  nav a {
    display: none;
    text-decoration: none;
    font-size: 0.95rem;
    padding: 0.6rem 0.75rem;
    border-radius: 999px;
    min-height: 44px;
    align-items: center;
  }
  nav a:hover {
    background: var(--panel);
  }
  nav a[aria-current='page'] {
    font-weight: 600;
  }
  @media (min-width: 600px) {
    nav a {
      display: inline-flex;
    }
    nav {
      gap: 0.5rem;
    }
  }
  main {
    max-width: var(--wrap);
    margin: 0 auto;
    padding: 0 var(--gutter) 3.5rem;
  }
  .foot {
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 0.88rem;
  }
  .foot .bar {
    padding-top: 1.4rem;
    padding-bottom: 2rem;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.4rem 1.5rem;
  }
  .foot p {
    margin: 0;
  }
  .mono {
    font-family: var(--mono);
    font-size: 0.8rem;
  }
</style>
