<script lang="ts">
  // Choices on a bank of cream piano-key switches, numbered on enamel plates.
  import type { ChoiceView } from '@taledrop/game-kit';
  let { choices, onchoose, disabled = false }: { choices: ChoiceView[]; onchoose: (c: ChoiceView) => void; disabled?: boolean } = $props();
</script>

<div class="bank" role="group" aria-label="Choices">
  {#each choices as c, i (c.choice.id + i)}
    <button class="key" disabled={disabled || !c.enabled} onclick={() => onchoose(c)} aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}>
      <span class="plate" aria-hidden="true">{i + 1}</span>
      <span class="text">
        {c.choice.text}
        {#if !c.enabled && c.choice.locked}<span class="locked">{c.choice.locked}</span>{/if}
      </span>
    </button>
  {/each}
</div>

<style>
  .bank {
    display: grid;
    gap: 0;
    margin: 1.4rem 0 0.5rem;
    border-radius: 6px 6px 10px 10px;
    background: var(--bakelite);
    padding: 6px 6px 9px;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.25);
  }
  .key {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    min-height: 52px;
    width: 100%;
    text-align: left;
    padding: 0.7rem 0.9rem 0.75rem 0.6rem;
    margin: 0;
    font: inherit;
    font-size: 0.98em;
    line-height: 1.35;
    color: var(--ink);
    background: linear-gradient(#f6f0de, #e9e0c6 88%, #d9cfb2);
    border: 0;
    border-bottom: 1px solid #b9ad8c;
    border-radius: 3px;
    box-shadow: 0 3px 0 #a99c79, inset 0 1px 0 rgba(255, 255, 255, 0.7);
    transform: translateY(0);
    transition: transform 70ms ease, box-shadow 70ms ease, background 120ms;
    cursor: pointer;
  }
  .key + .key {
    margin-top: 6px;
  }
  .key:hover:not(:disabled) {
    background: linear-gradient(#fbf6e6, #efe7cf 88%, #ded4b8);
  }
  .key:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: 0 0 0 #a99c79, inset 0 1px 2px rgba(0, 0, 0, 0.15);
  }
  .key:focus-visible {
    outline: 3px solid var(--lamp);
    outline-offset: 2px;
  }
  .key:disabled {
    cursor: not-allowed;
    color: #6c6656;
    background: #d8d0ba;
    box-shadow: 0 2px 0 #a99c79;
  }
  .plate {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    background: var(--bakelite);
    color: var(--enamel);
    font-family: var(--type);
    font-size: 0.85rem;
    box-shadow: inset 0 0 0 2px #3b2f26;
  }
  .text {
    display: grid;
    gap: 0.15rem;
  }
  .locked {
    font-family: var(--type);
    font-size: 0.8rem;
    color: var(--margin);
  }
</style>
