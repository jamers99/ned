<script lang="ts">
  import LogHeader from '../components/LogHeader.svelte';
  import NumberStepper from '../components/NumberStepper.svelte';
  import Sheet from '../components/Sheet.svelte';
  import { addEvent } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { close } from '../lib/nav.svelte.ts';

  // How much Mom pumped and when, starting from last time's amount.
  let { events }: { events: BabyEvent[] } = $props();

  // svelte-ignore state_referenced_locally
  let oz = $state(events.filter(e => e.Type === 'Pump').at(-1)?.BottleOz ?? 4);
  let picked = $state<number | null>(null);

  function save() {
    const at = picked ?? Date.now();
    void addEvent({ Type: 'Pump', Start: at, End: at, BottleOz: oz });
    close();
  }
</script>

<Sheet>
  <LogHeader title="Pump" label="Pumped at" bind:picked />
  <NumberStepper label="Amount" name="Pumped ounces" unit="oz" value={oz} step={0.5} onset={n => (oz = n)} />
  <button class="primary-dark" onclick={save}>Save</button>
</Sheet>
