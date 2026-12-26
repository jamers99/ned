<script lang="ts">
  import BarChart from '../components/BarChart.svelte';
  import Icon from '../components/Icon.svelte';
  import NumberStepper from '../components/NumberStepper.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addEvent, deleteEvent, updateEvent, updateSettings } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { appear } from '../lib/motion.ts';
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, longDate, startBefore, startOfDay } from '../lib/time.ts';
  import { maxWaterOz, ounces, waterByDay, waterIn } from '../lib/water.ts';

  // Mom's own tab: water for now. One tap logs a bottle, and everything about it is set right here, with no
  // sheet to open: the last one is undone or corrected in the card, and the bottle's size sits under the button.
  let { events, bottleOz }: { events: BabyEvent[]; bottleOz: number } = $props();

  const today = $derived(startOfDay(clock.now));
  const water = $derived(waterIn(events, today));
  const last = $derived(water.at(-1));
  const week = $derived(waterByDay(events, today).map(d => ({ label: d.label, value: d.oz })));

  let fixing = $state(false);
  let sizing = $state(false);

  function drink() {
    const at = Date.now();
    fixing = false;
    void addEvent({ Type: 'Water', Start: at, End: at, WaterOz: bottleOz });
  }

  function undo(entry: BabyEvent) {
    fixing = false;
    void deleteEvent(entry.Guid);
  }

  function setTime(entry: BabyEvent, picked: number) {
    const at = startBefore(Date.now(), picked);
    void updateEvent(entry.Guid, { Start: at, End: at });
  }
</script>

<div class="screen" in:appear|global>
  <header>
    <div class="date">{longDate(clock.now)}</div>
    <h1 class="serif">Mom</h1>
  </header>

  <section class="card water">
    <div class="label">Water today</div>
    <div class="total serif">{ounces(water)} <span>oz</span></div>
    <div class="last">
      {#if last}
        <span class="label">Last at {clockTime(last.Start)}</span>
        <button class="pill" aria-expanded={fixing} onclick={() => (fixing = !fixing)}>Change</button>
        <button class="pill" onclick={() => undo(last)}>Undo</button>
      {:else}
        <span class="label">None yet</span>
      {/if}
    </div>
    {#if last && fixing}
      <NumberStepper label="Last" name="Last ounces" unit="oz" value={last.WaterOz ?? 0} max={maxWaterOz}
        onset={oz => updateEvent(last.Guid, { WaterOz: oz })} />
      <TimeInput class="pill" value={last.Start} onchange={t => setTime(last, t)} label="Last at">
        At {clockTime(last.Start)}
      </TimeInput>
    {/if}
  </section>

  <button class="add serif" onclick={drink}>
    <Icon name="bottle" size={30} width={1.8} />
    Add {bottleOz} oz
  </button>

  {#if sizing}
    <section class="card size">
      <NumberStepper label="Bottle size" name="Bottle ounces" unit="oz" value={bottleOz} max={maxWaterOz}
        onset={oz => oz > 0 && updateSettings({ WaterOz: oz })} />
      <button class="pill" onclick={() => (sizing = false)}>Done</button>
    </section>
  {:else}
    <button class="pill resize" onclick={() => (sizing = true)}>Change bottle size</button>
  {/if}

  <section class="card week">
    <div class="serif title">This week <span class="label">oz a day</span></div>
    <BarChart rows={week} digits={0} />
  </section>
</div>

<style>
  .date,
  .label {
    font-family: var(--sans);
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }

  .date {
    letter-spacing: 0.04em;
  }

  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .water {
    border-radius: 26px;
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
    color: var(--on-water);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 26px;
    font-weight: 600;
  }

  .resize {
    align-self: center;
  }

  .size {
    padding: 14px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .size .pill {
    align-self: flex-end;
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
