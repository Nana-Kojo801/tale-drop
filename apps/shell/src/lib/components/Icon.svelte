<script lang="ts">
  type Name = 'arrow' | 'play' | 'moon' | 'sun' | 'hourglass' | 'spark' | 'back' | 'check';
  let { name, size = 18 }: { name: Name; size?: number } = $props();
</script>

<svg class="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  {#if name === 'arrow'}
    <path d="M4 12h15M13 6l6 6-6 6" />
  {:else if name === 'back'}
    <path d="M20 12H5M11 6l-6 6 6 6" />
  {:else if name === 'play'}
    <path class="fill" d="M8 5.5v13l10.5-6.5z" />
  {:else if name === 'moon'}
    <path class="fill" d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8z" />
  {:else if name === 'sun'}
    <circle class="fill" cx="12" cy="12" r="4.2" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
  {:else if name === 'hourglass'}
    <path d="M6 2.8h12M6 21.2h12" stroke-width="2.4" />
    <path d="M7.2 3v3.2c0 2.6 2.4 4.1 4.8 5.8 2.4-1.7 4.8-3.2 4.8-5.8V3M7.2 21v-3.2c0-2.6 2.4-4.1 4.8-5.8 2.4 1.7 4.8 3.2 4.8 5.8V21" />
    <path class="fill" d="M9 19.6c0-1.6 1.4-2.6 3-3.6 1.6 1 3 2 3 3.6z" />
  {:else if name === 'spark'}
    <path class="fill" d="M12 2.5c.6 4.9 2.6 6.9 7.5 7.5v1c-4.9.6-6.9 2.6-7.5 7.5h-1c-.6-4.9-2.6-6.9-7.5-7.5v-1c4.9-.6 6.9-2.6 7.5-7.5z" transform="translate(.5 1.5)" />
  {:else if name === 'check'}
    <path d="M4.5 12.5l5 5 10-11" />
  {/if}
</svg>

<style>
  .icon {
    display: inline-block;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .fill {
    fill: currentColor;
    stroke: none;
  }
</style>
