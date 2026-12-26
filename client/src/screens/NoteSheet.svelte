<script lang="ts">
  import LogHeader from '../components/LogHeader.svelte';
  import Sheet from '../components/Sheet.svelte';
  import { addEvent } from '../lib/actions.ts';
  import { db } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';
  import { noteSuggestions } from '../lib/notes.ts';
  import { live } from '../lib/state.svelte.ts';

  // Mom's medicines and vitamins are notes of their own kind: typed freely, and offered again the next time.
  let { type = 'Note' }: { type?: 'Note' | 'Medicine' } = $props();

  let text = $state('');
  let field: HTMLTextAreaElement;
  let picked = $state<number | null>(null);

  const notes = live(async () => (await db.events.orderBy('Start').reverse()
    .filter(e => e.Type === type && !e.Deleted).toArray()).map(e => e.Text), [] as string[]);
  const suggestions = $derived(noteSuggestions(notes.value, text));

  // The keyboard came up for a stand-in during the tap that opened the sheet (`open` in nav), so it moves here.
  $effect(() => field.focus());

  // Fills in the note and keeps typing, to add a dose or a detail.
  function pick(note: string) {
    text = note;
    field.focus();
    field.setSelectionRange(note.length, note.length);
  }

  function save() {
    const when = picked ?? Date.now();
    if (text.trim()) void addEvent({ Type: type, Start: when, End: when, Text: text.trim() });
    close();
  }
</script>

<Sheet onclose={save}>
  <LogHeader title={type === 'Note' ? 'Note' : 'Meds & vitamins'} label="{type} time" bind:picked />
  <textarea bind:value={text} bind:this={field} rows="4" placeholder={type === 'Note' ? 'What happened?' : 'What did Mom take?'} aria-label={type}></textarea>
  {#if suggestions.length}
    <!-- Taps don't take focus from the note, so the keyboard stays open. -->
    <div class="chips" role="presentation" onmousedown={e => e.preventDefault()}>
      {#each suggestions as note (note)}
        <button class="chip" onclick={() => pick(note)}><span>{note}</span></button>
      {/each}
    </div>
  {/if}
  <button class="primary-dark" disabled={!text.trim()} onclick={save}>Save{type === 'Note' ? ' note' : ''}</button>
</Sheet>

<style>
  textarea {
    width: 100%;
    border-radius: 18px;
    border: 1px solid var(--line);
    background: var(--ground);
    padding: 14px 16px;
    font-size: 16px;
    font-weight: 600;
    resize: none;
    outline: 0;
  }

  .chip {
    max-width: 100%;
  }

  .chip span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
