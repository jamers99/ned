<script lang="ts">
  import NumberStepper from '../components/NumberStepper.svelte';
  import Sheet from '../components/Sheet.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, startBefore } from '../lib/time.ts';

  // How much Mom pumped and when, starting from last time's amount.
  let { events }: { events: BabyEvent[] } = $props();

  // svelte-ignore state_referenced_locally
  let oz = $state(events.filter(e => e.Type === 'Pump').at(-1)?.BottleOz ?? 4);
  // Now until a time is picked; a time later than now means yesterday.
  let picked = $state<number | null>(null);

  function save() {
    const at = picked ?? Date.now();
    void addEvent({ Type: 'Pump', Start: at, End: at, BottleOz: oz });
    close();
  }
</script>

<Sheet>
  <div class="screen-header">
    <span class="screen-title">Pump</span>
    <TimeInput class="pill" value={picked ?? clock.now} onchange={t => (picked = startBefore(Date.now(), t))}
      label="Pumped at">
      {picked == null ? 'Now' : clockTime(picked)} · change
    </TimeInput>
  </div>
  <NumberStepper label="Amount" name="Pumped ounces" unit="oz" value={oz} step={0.5} onset={n => (oz = n)} />
  <button class="primary-dark" onclick={save}>Save</button>
</Sheet>
