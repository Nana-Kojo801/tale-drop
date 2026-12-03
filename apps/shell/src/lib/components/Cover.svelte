<script lang="ts">
  import { asset } from '$app/paths';
  import type { CoverMotif, GameEntry } from '#lib/registry';

  let { game, eager = false }: { game: GameEntry; eager?: boolean } = $props();

  function hash(s: string) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  const motifs: CoverMotif[] = ['rings', 'tide', 'grid', 'bands', 'stars'];
  const h = $derived(hash(game.slug));
  const motif = $derived<CoverMotif>(game.cover?.motif ?? motifs[game.number % motifs.length]);
  const src = $derived(game.coverImage ? asset(game.coverImage as Parameters<typeof asset>[0]) : null);
  const stars = $derived(
    Array.from({ length: 40 }, (_, i) => {
      const v = hash(game.slug + i);
      return { x: v % 400, y: (v >> 7) % 300, r: 0.6 + ((v >> 14) % 10) / 6 };
    }),
  );
</script>

{#if src}
  <img class="cover" {src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
{:else}
  <!-- Generated grayscale art for games that don't ship their own cover.svg -->
  <svg class="cover" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="300" fill="#2b2b2b" />
    <g fill="none" stroke="#d9d9d9" stroke-linecap="round">
      {#if motif === 'rings'}
        {#each [20, 40, 60, 80, 100, 120, 140] as r, i}
          <circle cx={120 + (h % 160)} cy={110 + ((h >> 8) % 80)} {r} stroke-width={i % 3 ? 1 : 2.5} opacity={1 - i * 0.12} />
        {/each}
      {:else if motif === 'tide'}
        {#each Array.from({ length: 12 }) as _, i}
          <path d={`M-10 ${60 + i * 20} q50 -12 100 0 t100 0 t100 0 t100 0 t100 0`} stroke-width={i % 4 ? 1 : 2.5} opacity={0.9 - i * 0.05} />
        {/each}
      {:else if motif === 'grid'}
        {#each Array.from({ length: 11 }) as _, i}
          <line x1={20 + i * 36} y1="0" x2={20 + i * 36} y2="300" stroke-width="0.8" opacity="0.6" />
          <line x1="0" y1={10 + i * 28} x2="400" y2={10 + i * 28} stroke-width="0.8" opacity="0.6" />
        {/each}
      {:else if motif === 'bands'}
        {#each Array.from({ length: 9 }) as _, i}
          <line x1="-20" y1={40 + i * 36} x2="420" y2={i * 36 - 60} stroke-width={i === 4 ? 14 : 2} opacity="0.8" />
        {/each}
      {:else}
        {#each stars as s}
          <circle cx={s.x} cy={s.y} r={s.r} fill="#e6e6e6" stroke="none" />
        {/each}
      {/if}
    </g>
  </svg>
{/if}

<style>
  .cover {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    background: #2b2b2b;
  }
</style>
