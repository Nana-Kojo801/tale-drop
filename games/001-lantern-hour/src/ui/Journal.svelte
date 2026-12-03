<script lang="ts">
  // The engineer's log book: tabbed index cards clipped under the receiver.
  import type { Game } from '../game/game.svelte.ts';
  import { story, signals, code } from '../story.ts';
  import journal from '../../story/journal.json';

  let { game }: { game: Game } = $props();
  type Tab = 'watch' | 'freq' | 'people' | 'kit' | 'code';
  const TABS: [Tab, string][] = [
    ['watch', 'Watch'],
    ['freq', 'Frequencies'],
    ['people', 'People'],
    ['kit', 'Kit'],
    ['code', 'Code'],
  ];
  let tab = $state<Tab>('watch');
  let hintTier = $state(0);
  let hintKey = '';

  const goal = $derived.by(() => {
    void game.version;
    return journal.goals.find((g) => game.check(g.if))?.text ?? '';
  });
  const notes = $derived.by(() => {
    void game.version;
    return journal.notes.filter((n) => game.check(n.if)).map((n) => n.text);
  });
  const hint = $derived.by(() => {
    void game.version;
    return journal.hints.find((h) => game.check(h.if)) ?? null;
  });
  $effect(() => {
    const k = hint ? hint.if : '';
    if (k !== hintKey) {
      hintKey = k;
      hintTier = 0;
    }
  });
  const freqs = $derived.by(() => {
    void game.version;
    const byFreq = new Map<string, { freq: number; range: string; label: string; heard: boolean }>();
    for (const [id, s] of Object.entries(signals)) {
      const heard = game.heardEver.includes(id);
      if (!heard && !game.check(s.knownIf)) continue;
      const key = `${s.range}:${s.freq}`;
      const prev = byFreq.get(key);
      byFreq.set(key, { freq: s.freq, range: s.range, label: prev?.heard && !heard ? prev.label : s.label, heard: heard || !!prev?.heard });
    }
    return [...byFreq.values()].sort((a, b) => a.freq - b.freq);
  });
  const people = $derived.by(() => {
    void game.version;
    return journal.people
      .map((p) => ({ ...p, lines: p.notes.filter((n) => game.check(n.if)).map((n) => n.text) }))
      .filter((p) => p.lines.length);
  });
  const kit = $derived.by(() => {
    void game.version;
    return game.items.map((id) => story.meta.items[id]).filter(Boolean);
  });
  const showPlaylist = $derived(game.heardEver.includes('ghost_tue') || game.has('code_solved'));
  const showIndex = $derived(game.has('seen_index') || game.has('code_solved'));
  const showCard = $derived(game.hasItem('club_card') || game.has('code_solved'));
</script>

<section class="book" aria-label="Log book">
  <div class="tabs" role="tablist">
    {#each TABS as [id, label]}
      <button role="tab" id="tab-{id}" aria-selected={tab === id} aria-controls="panel-{id}" onclick={() => (tab = id)}>{label}</button>
    {/each}
  </div>
  <div class="card" role="tabpanel" id="panel-{tab}" aria-labelledby="tab-{tab}">
    {#if tab === 'watch'}
      <h3>Now</h3>
      <p class="goal">{goal}</p>
      {#if hint}
        <div class="stuck">
          {#each hint.tiers.slice(0, hintTier) as t}<p class="tier">{t}</p>{/each}
          {#if hintTier < hint.tiers.length}
            <button class="link" onclick={() => hintTier++}>{hintTier === 0 ? 'Stuck?' : 'Plainer, please'}</button>
          {/if}
        </div>
      {/if}
      {#if notes.length}
        <h3>Noted</h3>
        <ul class="notes">{#each notes as n}<li>{n}</li>{/each}</ul>
      {/if}
    {:else if tab === 'freq'}
      {#if freqs.length}
        <table>
          <thead><tr><th scope="col">kc/s</th><th scope="col">Band</th><th scope="col">What</th></tr></thead>
          <tbody>
            {#each freqs as f}
              <tr class:heard={f.heard}><td>{f.freq}</td><td>{f.range}</td><td>{f.label}{f.heard ? ' ✓' : ''}</td></tr>
            {/each}
          </tbody>
        </table>
        <p class="small">Pencil ticks on the glass are frequencies you've learned. Ringed ones you've logged.</p>
      {:else}
        <p class="small">No frequencies noted yet.</p>
      {/if}
    {:else if tab === 'people'}
      {#each people as p}
        <div class="person">
          <h3>{p.name}<small>{p.role}</small></h3>
          <ul class="notes">{#each p.lines as l}<li>{l}</li>{/each}</ul>
        </div>
      {/each}
    {:else if tab === 'kit'}
      {#if kit.length}
        {#each kit as it}
          <div class="item"><h3>{it.name}</h3><p>{it.desc}</p></div>
        {/each}
      {:else}
        <p class="small">A toolbag, a soldering iron, a flask, and nothing else worth writing down.</p>
      {/if}
    {:else if tab === 'code'}
      {#if !showPlaylist && !showIndex && !showCard}
        <p class="small">Nothing here yet.</p>
      {/if}
      {#if game.has('code_solved')}
        <p class="decoded">TROUBLE ABOARD · THURSDAY · SLACK WATER · ALL BOATS · STAND BY</p>
      {/if}
      {#if showPlaylist}
        <h3>Tuesday's playlist, 1252 kc/s</h3>
        <ol class="small-list">{#each code.playlist as r}<li>“{r.title}”, {r.artist}</li>{/each}</ol>
      {/if}
      {#if showIndex}
        <h3>Library index cards</h3>
        <table>
          <thead><tr><th scope="col">Title</th><th scope="col">Label</th></tr></thead>
          <tbody>{#each code.index as r}<tr><td>“{r.title}”<br /><small>{r.artist}</small></td><td>{r.label}</td></tr>{/each}</tbody>
        </table>
      {/if}
      {#if showCard}
        <h3>Back of the club card</h3>
        <table>
          <tbody>{#each code.card as c}<tr><td>{c.label}</td><td>{c.meaning}</td></tr>{/each}</tbody>
        </table>
      {/if}
    {/if}
  </div>
</section>

<style>
  .book {
    color: var(--ink);
  }
  .tabs {
    display: flex;
    gap: 3px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tabs button {
    flex: none;
    min-height: 44px;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 6px 6px 0 0;
    font-family: var(--type);
    font-size: 0.82rem;
    color: var(--ink);
    background: #cfcdbb;
    cursor: pointer;
  }
  .tabs button[aria-selected='true'] {
    background: var(--foolscap);
    font-weight: 700;
  }
  .tabs button:focus-visible,
  .link:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: -3px;
  }
  .card {
    background: var(--foolscap);
    border-radius: 0 6px 6px 6px;
    padding: 0.9rem 1rem 1rem;
    font-size: 0.93rem;
    line-height: 1.5;
    max-height: var(--book-max, none);
    overflow: auto;
  }
  h3 {
    font-family: var(--engraved);
    font-size: 0.62rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    margin: 0.9rem 0 0.35rem;
    color: var(--margin);
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }
  h3:first-child {
    margin-top: 0;
  }
  h3 small {
    font-family: var(--type);
    font-size: 0.78rem;
    letter-spacing: 0;
    text-transform: none;
    color: var(--ink);
  }
  .goal {
    margin: 0;
    font-weight: 600;
  }
  .stuck {
    margin-top: 0.5rem;
  }
  .tier {
    font-family: var(--type);
    font-size: 0.85rem;
    margin: 0.3rem 0;
  }
  .link {
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--margin);
    font-family: var(--type);
    font-size: 0.85rem;
    text-decoration: underline;
    cursor: pointer;
  }
  .notes {
    margin: 0;
    padding-left: 1.1rem;
    display: grid;
    gap: 0.35rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--type);
    font-size: 0.82rem;
  }
  th {
    text-align: left;
    font-weight: 700;
    border-bottom: 1.2px solid var(--ink);
  }
  td,
  th {
    padding: 0.3rem 0.4rem 0.3rem 0;
    vertical-align: top;
  }
  tr + tr td {
    border-top: 1px solid rgba(28, 40, 51, 0.15);
  }
  tr.heard td {
    font-weight: 700;
  }
  .small,
  small {
    font-size: 0.8rem;
  }
  .small-list {
    margin: 0;
    padding-left: 1.2rem;
    font-size: 0.88rem;
  }
  .decoded {
    font-family: var(--type);
    font-weight: 700;
    color: var(--margin);
    border: 1.5px solid var(--margin);
    padding: 0.5rem 0.6rem;
    margin: 0 0 0.6rem;
    transform: rotate(-0.6deg);
  }
  .item p {
    margin: 0;
  }
</style>
