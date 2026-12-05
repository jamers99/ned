<script lang="ts">
  import Sheet from '../components/Sheet.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent } from '../lib/actions.ts';
  import type { DiaperKind } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, day } from '../lib/time.ts';

  // One tap logs it: the kind saves at now (or the time picked first) and closes the sheet.
  let picked = $state<number | null>(null);
  const kinds: [DiaperKind, string][] = [['Wet', 'Wet'], ['Dirty', 'Dirty'], ['Both', 'Both']];

  // Missed logging never reaches back more than a day, so a time later than now was yesterday.
  const earlier = (at: number) => (at > Date.now() ? at - day : at);

  function save(kind: DiaperKind) {
    const at = picked ?? Date.now();
    void addEvent({ Type: 'Diaper', Start: at, End: at, DiaperKind: kind });
    // Reopened while it slides away, the sheet comes back as it was, so it forgets the picked time now.
    picked = null;
    close();
  }
</script>

<Sheet>
  <div class="title">
    <span class="screen-title">Diaper</span>
    <TimeInput class="pill" value={picked ?? clock.now} onchange={t => (picked = earlier(t))} label="Changed at">
      {picked == null ? 'Now' : clockTime(picked)} · change
    </TimeInput>
  </div>
  <div class="kinds">
    {#each kinds as [kind, text] (kind)}
      <button class="kind serif" onclick={() => save(kind)}>{text}</button>
    {/each}
  </div>
</Sheet>

<style>
  .title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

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
