<script lang="ts">
  // Hand-drawn icons in the log's ink weight.
  let { name, size = 22 }: { name: string; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'valve'}
    <path d="M8.5 20.5h7M9 20.5v-2.2M15 20.5v-2.2M7.6 18.3h8.8c.4-5 .5-8.6-.3-11.1C15.4 5 13.9 3.6 12 3.6S8.6 5 7.9 7.2c-.8 2.5-.7 6.1-.3 11.1Z" />
    <path d="M10 15.8V9.6M14 15.8V9.6M10 9.6c.6-1 1.3-1.4 2-1.4s1.4.4 2 1.4" />
  {:else if name === 'pencil'}
    <path d="M4.2 19.8l1.1-4.2L15.9 5a1.9 1.9 0 0 1 2.7 0l.4.4a1.9 1.9 0 0 1 0 2.7L8.4 18.7l-4.2 1.1Z" />
    <path d="M13.9 7l3 3M5.3 15.6l3.1 3.1" />
  {:else if name === 'speaker'}
    <path d="M4 9.4h3.1L12 5.2v13.6l-4.9-4.2H4z" />
    <path d="M15.4 9.2c.9.8 1.3 1.7 1.3 2.8s-.4 2-1.3 2.8M17.9 6.8c1.6 1.4 2.4 3.2 2.4 5.2s-.8 3.8-2.4 5.2" />
  {:else if name === 'muted'}
    <path d="M4 9.4h3.1L12 5.2v13.6l-4.9-4.2H4z" />
    <path d="M16 9.6l4.4 4.8M20.4 9.6L16 14.4" />
  {:else if name === 'anchor'}
    <path d="M12 7.6v13M8.6 10.6h6.8M12 20.6c-3.9 0-6.9-2.6-7.5-6.1M12 20.6c3.9 0 6.9-2.6 7.5-6.1M3.4 15.6l1.1-1.2 1.6.9M20.6 15.6l-1.1-1.2-1.6.9" />
    <circle cx="12" cy="5.4" r="2.2" />
  {:else if name === 'door'}
    <path d="M6 20.5V4.3c0-.5.4-.8.9-.8h10.2c.5 0 .9.3.9.8v16.2M3.8 20.5h16.4" />
    <circle cx="14.6" cy="12.4" r=".9" />
  {:else if name === 'generator'}
    <rect x="3.6" y="7.4" width="16.8" height="10.4" rx="1.4" />
    <path d="M6.8 17.8v2.2M17.2 17.8v2.2M7.4 10.6v4M10 10.6v4M12.6 10.6v4M16.6 12.6l-1.8 2.4h2.2l-1.8 2.4" />
  {:else if name === 'mic'}
    <rect x="9" y="3.4" width="6" height="10.4" rx="3" />
    <path d="M6.2 11.2c0 3.4 2.6 5.8 5.8 5.8s5.8-2.4 5.8-5.8M12 17v3.6M8.8 20.6h6.4" />
  {:else if name === 'close'}
    <path d="M6 6l12 12M18 6L6 18" />
  {:else if name === 'up'}
    <path d="M6 15l6-6 6 6" />
  {:else if name === 'down'}
    <path d="M6 9l6 6 6-6" />
  {:else if name === 'menu'}
    <path d="M4.5 7.2h15M4.5 12h15M4.5 16.8h15" />
  {/if}
</svg>
