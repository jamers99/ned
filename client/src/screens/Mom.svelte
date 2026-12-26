<script lang="ts">
  import BarChart from '../components/BarChart.svelte';
  import Icon from '../components/Icon.svelte';
  import NumberStepper from '../components/NumberStepper.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent, deleteEvent, updateEvent, updateSettings } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { appear } from '../lib/motion.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, startBefore, startOfDay } from '../lib/time.ts';
  import { ounces, waterByDay, waterIn } from '../lib/water.ts';

  // Mom's own tab: water for now. One tap logs a bottle, and everything about it is set right here, with no
  // sheet to open.
  let { events, bottleOz }: { events: BabyEvent[]; bottleOz: number } = $props();

  const today = $derived(startOfDay(clock.now));
  const water = $derived(waterIn(events, today));

  // The entry being fixed stays the same one, even when its new time puts it behind another.
  let fixing = $state<string | null>(null);
  const last = $derived(events.find(e => e.Guid === fixing) ?? water.at(-1));
  let sizing = $state(false);

  function drink() {
    const at = Date.now();
    fixing = null;
    void addEvent({ Type: 'Water', Start: at, End: at, WaterOz: bottleOz });
  }

  function undo(entry: BabyEvent) {
    fixing = null;
    void deleteEvent(entry.Guid);
  }

  function setTime(entry: BabyEvent, picked: number) {
    const at = startBefore(Date.now(), picked);
    void updateEvent(entry.Guid, { Start: at, End: at });
  }
</script>

<div class="screen" in:appear|global>
  <h1 class="serif">Mom</h1>

  <section class="card water">
    <div class="label">Water today</div>
    <div class="total serif">{ounces(water)} <span>oz</span></div>
    <div class="last">
      {#if last}
        <span class="label">Last at {clockTime(last.Start)}</span>
        <button class="pill" aria-expanded={fixing != null} onclick={() => (fixing = fixing ? null : last.Guid)}>Change</button>
        <button class="pill" onclick={() => undo(last)}>Undo</button>
      {:else}
        <span class="label">None yet</span>
      {/if}
    </div>
    {#if last && fixing}
      <NumberStepper label="Amount" name="Last ounces" unit="oz" value={last.WaterOz ?? 0}
        onset={oz => updateEvent(last.Guid, { WaterOz: oz })} />
      <TimeInput class="pill" value={last.Start} onchange={t => setTime(last, t)} label="Last at">
        At {clockTime(last.Start)}
      </TimeInput>
    {/if}
  </section>

  <!-- The bottle's size is set on the button that adds it: once, and rarely again. -->
  <div class="bottle">
    <button class="add serif" onclick={drink}>
      <Icon name="bottle" size={30} width={1.8} />
      Add {bottleOz} oz
    </button>
    <button class="size" aria-label="Bottle size" aria-expanded={sizing} onclick={() => (sizing = !sizing)}>
      <Icon name="pencil" size={20} />
    </button>
  </div>
  {#if sizing}
    <NumberStepper label="Bottle size" name="Bottle ounces" unit="oz" value={bottleOz}
      onset={oz => updateSettings({ WaterOz: Math.max(1, oz) })} />
  {/if}

  <section class="card week">
    <div class="serif title">This week <span class="label">oz a day</span></div>
    <BarChart rows={waterByDay(events, today)} digits={0} />
  </section>
</div>

<style>
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 600;
  }

  .label {
    font-family: var(--sans);
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }

  .water {
    padding: 20px 22px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .total {
    font-size: 66px;
    font-weight: 400;
    letter-spacing: -0.03em;
    line-height: 1;
  }

  .total span {
    font-size: 28px;
    letter-spacing: 0;
  }

  .last {
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .last .label {
    flex: 1;
  }

  .water :global(.time-input) {
    align-self: flex-end;
  }

  .bottle {
    display: flex;
    border-radius: 30px;
    background: var(--water);
  }

  .bottle button {
    border: 0;
    background: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .add {
    flex: 1;
    min-height: 120px;
    padding-left: 64px;
    gap: 12px;
    font-size: 26px;
    font-weight: 600;
  }

  .size {
    width: 64px;
  }

  .week {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    --bar: var(--line);
    --bar-latest: var(--water);
  }

  .title {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 18px;
    font-weight: 600;
  }
</style>
