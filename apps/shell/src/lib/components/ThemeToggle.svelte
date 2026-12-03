<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';

  let theme = $state<'light' | 'dark'>('light');
  onMount(() => {
    theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  });
  function toggle() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('taledrop:theme', theme);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  }
</script>

<button class="toggle" type="button" onclick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={theme === 'dark'}>
  <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
</button>

<style>
  .toggle {
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 0;
    background: var(--panel);
    color: var(--ink);
    display: grid;
    place-items: center;
    cursor: pointer;
    transition: background 150ms ease, transform 120ms ease;
  }
  .toggle:hover {
    background: var(--panel-hover);
  }
  .toggle:active {
    transform: scale(0.94);
  }
</style>
