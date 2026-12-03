<script lang="ts">
  // Starting runner: replace with this game's own interface (see DESIGN.md).
  import { newGame, visibleParagraphs, visibleChoices, choose, toSerializable, fromSerializable, libraryHref } from '@taledrop/game-kit';
  import { createSaveSlot } from '@taledrop/save';
  import { story } from './story';

  const slot = createSaveSlot<ReturnType<typeof toSerializable>>({ slug: '001-lantern-hour', version: 1 });
  const loaded = slot.load();
  let s = $state(loaded.status === 'ok' ? (fromSerializable(story, loaded.data) ?? newGame(story)) : newGame(story));
  const scene = $derived(story.scenes[s.scene]);
  const library = libraryHref(import.meta.env.BASE_URL);

  function pick(i: number) {
    const view = visibleChoices(scene, s)[i];
    if (!view?.enabled) return;
    choose(story, s, view.choice);
    s = { ...s };
    slot.save(toSerializable(s));
  }
</script>

<main>
  <a href={library}>Tale Drop library</a>
  <div aria-live="polite">
    {#each visibleParagraphs(scene, s) as p}<p>{p.text}</p>{/each}
  </div>
  {#each visibleChoices(scene, s) as c, i}
    <button disabled={!c.enabled} onclick={() => pick(i)}>{c.choice.text}</button>
  {/each}
</main>
