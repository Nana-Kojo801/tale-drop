<script lang="ts">
  import type { CoverMotif, GameEntry } from '#lib/registry';
  import { pad } from '#lib/registry';

  let { game, size = 'md' }: { game: GameEntry; size?: 'sm' | 'md' | 'lg' } = $props();

  // Small deterministic hash so every game gets its own composition.
  function hash(s: string) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  const motifs: CoverMotif[] = ['rings', 'tide', 'grid', 'bands', 'stars'];
  const h = $derived(hash(game.slug));
  const motif = $derived<CoverMotif>(game.cover?.motif ?? motifs[game.number % motifs.length]);
  const cx = $derived(30 + (h % 40));
  const cy = $derived(36 + ((h >> 8) % 30));
  const stars = $derived(
    Array.from({ length: 34 }, (_, i) => {
      const v = hash(game.slug + i);
      return { x: v % 100, y: (v >> 7) % 120, r: 0.35 + ((v >> 14) % 10) / 14 };
    }),
  );
</script>

<svg
  class="cover {size}"
  viewBox="0 0 100 130"
  role="img"
  aria-label="Cover for No. {pad(game.number)}, {game.title}"
  style="--accent: {game.accent}"
>
  <rect width="100" height="130" fill="var(--accent)" />
  <g class="motif" fill="none" stroke="var(--paper)" stroke-linecap="round">
    {#if motif === 'rings'}
      {#each [8, 15, 22, 29, 36, 43, 50, 57] as r, i}
        <circle cx={cx} cy={cy} r={r} stroke-width={i % 3 === 0 ? 1.4 : 0.6} opacity={1 - i * 0.09} stroke-dasharray={i % 2 ? '1.5 2.5' : 'none'} />
      {/each}
      <circle cx={cx} cy={cy} r="2.6" fill="var(--paper)" stroke="none" />
    {:else if motif === 'tide'}
      {#each Array.from({ length: 11 }) as _, i}
        <path d={`M-5 ${30 + i * 7} q 12.5 ${-4 - (i % 3)} 25 0 t 25 0 t 25 0 t 25 0 t 25 0`} stroke-width={i % 4 === 0 ? 1.3 : 0.6} />
      {/each}
    {:else if motif === 'grid'}
      {#each Array.from({ length: 9 }) as _, i}
        <line x1={10 + i * 10} y1="14" x2={10 + i * 10} y2="96" stroke-width="0.5" />
        <line x1="6" y1={18 + i * 9.5} x2="94" y2={18 + i * 9.5} stroke-width="0.5" />
      {/each}
      <rect x={20 + (h % 5) * 10} y={27.5 + ((h >> 4) % 5) * 9.5} width="10" height="9.5" fill="var(--paper)" stroke="none" />
    {:else if motif === 'bands'}
      {#each Array.from({ length: 7 }) as _, i}
        <line x1="-10" y1={20 + i * 12} x2="110" y2={i * 12 - 10} stroke-width={i === 3 ? 5 : 1} />
      {/each}
    {:else}
      {#each stars as s}
        <circle cx={s.x} cy={s.y * 0.8} r={s.r} fill="var(--paper)" stroke="none" />
      {/each}
    {/if}
  </g>
  <rect x="0" y="100" width="100" height="30" fill="var(--ink)" />
  <text x="7" y="113" class="num">No. {pad(game.number)}</text>
  <text x="7" y="124" class="ttl">{game.title}</text>
</svg>

<style>
  .cover {
    display: block;
    width: 100%;
    height: auto;
    box-shadow:
      0 1px 0 rgba(28, 25, 21, 0.15),
      6px 8px 0 -2px rgba(28, 25, 21, 0.12);
  }
  .num {
    font-family: var(--mono);
    font-size: 6px;
    letter-spacing: 0.12em;
    fill: var(--accent);
  }
  .ttl {
    font-family: var(--serif);
    font-size: 8.5px;
    font-style: italic;
    fill: var(--paper);
  }
  .sm .ttl {
    display: none;
  }
  .sm .num {
    font-size: 9px;
    transform: translateY(6px);
  }
</style>
