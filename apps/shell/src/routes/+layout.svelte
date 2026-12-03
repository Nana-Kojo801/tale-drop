<script lang="ts">
  import '@fontsource-variable/newsreader/opsz.css';
  import '@fontsource-variable/newsreader/opsz-italic.css';
  import '@fontsource/ibm-plex-mono/latin-400.css';
  import '@fontsource/ibm-plex-mono/latin-500.css';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  let { children } = $props();
  const onAbout = $derived(page.route.id === '/about');
</script>

<a class="skip" href="#main">Skip to content</a>

<header class="masthead">
  <a class="wordmark" href={resolve('/')} aria-label="Tale Drop, home">
    <span class="tale">Tale</span><span class="drop">Drop</span>
  </a>
  <nav aria-label="Site">
    <a href={resolve('/')} aria-current={!onAbout && page.route.id === '/' ? 'page' : undefined}>Library</a>
    <a href={resolve('/about')} aria-current={onAbout ? 'page' : undefined}>About</a>
  </nav>
  <p class="dek">A new text adventure on the shelf every week. Words, buttons, music, and nothing to download.</p>
</header>

<main id="main">
  {@render children()}
</main>

<footer class="foot">
  <p>Your saves live in this browser only. No accounts, no tracking.</p>
  <p class="small">Every game here is written, scored and set in type for this shelf.</p>
</footer>

<style>
  :global(:root) {
    --paper: #f1ebdf;
    --paper-deep: #e7dfcf;
    --ink: #1c1915;
    --muted: #5f574d;
    --rule: #c9bda9;
    --accent: #c4502c;
    --accent-text: #a63d1c;
    --serif: 'Newsreader Variable', 'Iowan Old Style', 'Palatino Linotype', Georgia, serif;
    --mono: 'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;
    --measure: 64ch;
    --gutter: clamp(1.1rem, 4.5vw, 2.5rem);
    color-scheme: light;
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
    background-color: var(--paper);
    /* faint laid-paper lines: the reading room's stationery */
    background-image: repeating-linear-gradient(0deg, transparent 0 3px, rgba(28, 25, 21, 0.018) 3px 4px);
    color: var(--ink);
    font-family: var(--serif);
    font-size: 1.125rem;
    line-height: 1.55;
    font-variation-settings: 'opsz' 14;
    font-optical-sizing: auto;
  }
  :global(a) {
    color: inherit;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }
  :global(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }
  :global(h1, h2, h3) {
    font-weight: 500;
    line-height: 1.1;
  }
  @media (prefers-reduced-motion: reduce) {
    :global(*, *::before, *::after) {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }

  .skip {
    position: absolute;
    left: -999px;
    top: 0.5rem;
    background: var(--ink);
    color: var(--paper);
    padding: 0.5rem 0.8rem;
    font-family: var(--mono);
    font-size: 0.85rem;
    z-index: 10;
  }
  .skip:focus {
    left: 0.5rem;
  }

  .masthead {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: 0.4rem 1rem;
    padding: 1.4rem var(--gutter) 0.9rem;
    max-width: 72rem;
    margin: 0 auto;
    border-bottom: 3px double var(--ink);
  }
  .wordmark {
    text-decoration: none;
    font-size: clamp(2.2rem, 9vw, 3.4rem);
    line-height: 0.9;
    letter-spacing: -0.02em;
    font-variation-settings: 'opsz' 72;
  }
  .tale {
    font-style: italic;
    font-weight: 400;
  }
  .drop {
    font-weight: 600;
    margin-left: 0.08em;
    position: relative;
  }
  .drop::after {
    content: '';
    position: absolute;
    left: 0.05em;
    right: 0.05em;
    bottom: -0.06em;
    height: 0.09em;
    background: var(--accent);
  }
  nav {
    display: flex;
    gap: 0.2rem;
    font-family: var(--mono);
    font-size: 0.78rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  nav a {
    text-decoration: none;
    padding: 0.7rem 0.45rem;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
  }
  nav a[aria-current='page'] {
    text-decoration: underline;
    text-decoration-color: var(--accent);
    text-decoration-thickness: 2px;
  }
  .dek {
    grid-column: 1 / -1;
    margin: 0.5rem 0 0;
    font-style: italic;
    color: var(--muted);
    font-size: 1rem;
    max-width: 46ch;
  }
  main {
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 var(--gutter) 3rem;
  }
  .foot {
    max-width: 72rem;
    margin: 0 auto;
    padding: 1.5rem var(--gutter) 2.5rem;
    border-top: 1px solid var(--rule);
    font-family: var(--mono);
    font-size: 0.8rem;
    color: var(--muted);
  }
  .foot p {
    margin: 0 0 0.3rem;
  }
  .small {
    font-size: 0.75rem;
  }
</style>
