<script lang="ts">
  // The decode desk: Tuesday's playlist on the left, and for each record the
  // meaning the player reads off the club card. The labels are in the record
  // library's index (the Code tab of the log book). Wrong lines are marked;
  // there's no penalty.
  import type { AudioEngine } from '@taledrop/audio';
  import { code } from '../story.ts';
  import { sfx } from '../audio/music.ts';

  let { audio, onsolve }: { audio: AudioEngine; onsolve: () => void } = $props();
  const meanings = code.card.map((c) => c.meaning);
  let picks = $state<string[]>(code.playlist.map(() => ''));
  let marked = $state<boolean[] | null>(null);

  function read() {
    const ok = picks.map((p, i) => p === code.solution[i]);
    if (ok.every(Boolean)) {
      audio.sfx(sfx.discovery);
      onsolve();
    } else {
      marked = ok;
      audio.sfx(sfx.rattle);
    }
  }
</script>

<div class="desk">
  <p class="hint">Each record's label is on its index card. The card in Cosmo's bunk says what each label means. Look both up in the log book's Code tab.</p>
  <ol>
    {#each code.playlist as rec, i}
      <li class:wrong={marked && !marked[i]} class:right={marked && marked[i]}>
        <label>
          <span class="rec">“{rec.title}”<small>{rec.artist}</small></span>
          <select bind:value={picks[i]} onchange={() => (marked = null)}>
            <option value="">means…</option>
            {#each meanings as m}<option value={m}>{m}</option>{/each}
          </select>
        </label>
      </li>
    {/each}
  </ol>
  <button class="go" onclick={read} disabled={picks.some((p) => !p)}>Read it through</button>
  {#if marked}<p class="note" role="status">{marked.filter((x) => !x).length} {marked.filter((x) => !x).length === 1 ? 'line doesn’t' : 'lines don’t'} make sense yet. Check the label on the index card, not just the title.</p>{/if}
</div>

<style>
  .desk {
    margin: 1.2rem 0 0.4rem;
    padding: 0.9rem 1rem 1rem;
    border: 1.5px solid var(--ink);
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.25);
  }
  .hint {
    font-family: var(--type);
    font-size: 0.85rem;
    margin: 0 0 0.6rem;
  }
  ol {
    margin: 0;
    padding-left: 1.4rem;
    display: grid;
    gap: 0.55rem;
  }
  li::marker {
    font-family: var(--type);
  }
  label {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.4rem 0.8rem;
  }
  .rec {
    display: grid;
    line-height: 1.25;
  }
  small {
    font-family: var(--type);
    font-size: 0.78rem;
  }
  select {
    min-height: 44px;
    font: inherit;
    font-family: var(--type);
    font-size: 0.9rem;
    color: var(--ink);
    background: var(--foolscap);
    border: 1.3px solid var(--ink);
    border-radius: 3px;
    padding: 0 0.5rem;
    min-width: 11rem;
  }
  select:focus-visible,
  .go:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
  li.wrong select {
    border-color: var(--margin);
    box-shadow: 0 0 0 1px var(--margin);
  }
  .go {
    margin-top: 0.9rem;
    width: 100%;
    min-height: 50px;
    border: 0;
    border-radius: 6px;
    font-family: var(--engraved);
    font-size: 0.72rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--enamel);
    background: var(--bakelite);
    box-shadow: 0 3px 0 #000;
    cursor: pointer;
  }
  .go:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .note {
    font-family: var(--type);
    font-size: 0.85rem;
    color: var(--margin);
    margin: 0.6rem 0 0;
  }
</style>
