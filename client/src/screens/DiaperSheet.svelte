<script lang="ts">
  import Sheet from '../components/Sheet.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent } from '../lib/actions.ts';
  import type { DiaperKind } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, startBefore } from '../lib/time.ts';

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
  <div class="screen-header">
    <span class="screen-title">Diaper</span>
    <TimeInput class="pill" value={picked ?? clock.now} onchange={t => (picked = startBefore(Date.now(), t))}
      label="Changed at">
      {picked == null ? 'Now' : clockTime(picked)} · change
    </TimeInput>
  </div>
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
