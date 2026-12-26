<script lang="ts">
  import LogHeader from '../components/LogHeader.svelte';
  import Sheet from '../components/Sheet.svelte';
  import { addEvent } from '../lib/actions.ts';
  import type { DiaperKind } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';

  // One tap logs it: the kind saves at now (or the time picked first) and closes the sheet.
  let picked = $state<number | null>(null);
  const kinds: DiaperKind[] = ['Wet', 'Dirty', 'Both'];

  function save(kind: DiaperKind) {
    const at = picked ?? Date.now();
    void addEvent({ Type: 'Diaper', Start: at, End: at, DiaperKind: kind });
    close();
  }
</script>

<Sheet>
  <LogHeader title="Diaper" label="Changed at" bind:picked />
  <div class="kinds">
    {#each kinds as kind (kind)}
      <button class="kind serif" onclick={() => save(kind)}>{kind}</button>
    {/each}
  </div>
</Sheet>

<style>
  .kinds {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }

  .kind {
    min-height: 96px;
    border-radius: 28px;
    border: 1px solid var(--line);
    background: var(--ground);
    font-size: 22px;
    font-weight: 600;
  }
</style>
