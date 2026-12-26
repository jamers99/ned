<script lang="ts">
  import BarChart from '../components/BarChart.svelte';
  import HeaderButtons from '../components/HeaderButtons.svelte';
  import Icon from '../components/Icon.svelte';
  import LogCard from '../components/LogCard.svelte';
  import NumberStepper from '../components/NumberStepper.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent, deleteEvent, updateEvent, updateSettings } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { appear } from '../lib/motion.ts';
  import { open } from '../lib/nav.svelte.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { ago, clock as clockTime, startBefore, startOfDay } from '../lib/time.ts';
  import { ounces, waterByDay, waterIn } from '../lib/water.ts';

  // Mom's own tab. Water comes first: one tap logs a bottle, and everything about it is set right here, with no
  // sheet to open. What she took and what she pumped sit quietly below.
  let { events, bottleOz }: { events: BabyEvent[]; bottleOz: number } = $props();

  const today = $derived(startOfDay(clock.now));
  const water = $derived(waterIn(events, today));

  const medicine = $derived(events.filter(e => e.Type === 'Medicine').at(-1));
  const pump = $derived(events.filter(e => e.Type === 'Pump').at(-1));

  // The entry being fixed stays the same one, even when its new time puts it behind another.
  let fixing = $state<string | null>(null);
  const last = $derived(events.find(e => e.Guid === fixing) ?? water.findLast(e => e.Start <= Date.now()));
  let sizing = $state(false);

  function drink() {
    const at = Date.now();
    fixing = null;
    void addEvent({ Type: 'Water', Start: at, End: at, BottleOz: bottleOz });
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
  <header class="screen-header">
    <h1 class="serif">Mom</h1>
    <HeaderButtons>
      <button class="round-button" aria-label="Bottle size" aria-expanded={sizing} onclick={() => (sizing = !sizing)}>
        <Icon name="bottle" size={20} />
      </button>
    </HeaderButtons>
  </header>
  {#if sizing}
    <NumberStepper label="Bottle size" name="Bottle ounces" unit="oz" value={bottleOz} min={1}
      onset={oz => updateSettings({ WaterOz: oz })} />
  {/if}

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
      <NumberStepper label="Amount" name="Last ounces" unit="oz" value={last.BottleOz ?? 0}
        onset={oz => updateEvent(last.Guid, { BottleOz: oz })} />
      <TimeInput class="pill" value={last.Start} onchange={t => setTime(last, t)} label="Last at">
        At {clockTime(last.Start)}
      </TimeInput>
    {/if}
  </section>

  <button class="add serif" onclick={drink}>
    <Icon name="bottle" size={30} width={1.8} />
    Add {bottleOz} oz
  </button>

  <div class="more">
    <LogCard icon="pill" label="Meds & vitamins" stacked meta={medicine && `${ago(medicine.Start, clock.now)} · ${medicine.Text || 'Medicine'}`}
      onclick={() => open({ kind: 'note', type: 'Medicine' })} />
    <LogCard icon="pump" label="Pump" stacked meta={pump && `${ago(pump.Start, clock.now)} · ${pump.BottleOz ?? 0} oz`}
      onclick={() => open({ kind: 'pump' })} />
  </div>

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

  .add {
    min-height: 120px;
    border: 0;
    border-radius: 30px;
    background: var(--water);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 26px;
    font-weight: 600;
  }

  .more {
    display: flex;
    gap: 10px;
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
