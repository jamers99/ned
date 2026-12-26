<script lang="ts">
  import AddWaking from '../components/AddWaking.svelte';
  import NumberStepper from '../components/NumberStepper.svelte';
  import Sheet from '../components/Sheet.svelte';
  import SideTimes from '../components/SideTimes.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { deleteEvent, updateEvent, updateSleep } from '../lib/actions.ts';
  import { db, type BabyEvent, type DiaperKind, type SettledBy, type Side, type SleepLocation, type SleepOnset, type SolidAmount,
    type WakeMood } from '../lib/db.ts';
  import { amountText, diaperText, locationText, onsetChoices, settleChoices } from '../lib/describe.ts';
  import { close, nav } from '../lib/nav.svelte.ts';
  import { dayOf, wakingsDuring } from '../lib/sleep.ts';
  import { clock, live } from '../lib/state.svelte.ts';
  import { clock as clockTime, clockRange, startBefore, endAfter, mediumDate, startOfDay } from '../lib/time.ts';
  import { maxWaterOz } from '../lib/water.ts';

  let { guid }: { guid: string } = $props();

  const row = live((g: string) => db.events.get(g), undefined as BabyEvent | undefined, () => guid);
  const e = $derived(row.value);
  const now = $derived(clock.now);

  // A night's wakings, listed in its sheet so one missed at the time can be added afterwards.
  const night = $derived(e?.Type === 'Sleep' && e.IsNight ? e : undefined);
  const wakings = live(async (n: BabyEvent | undefined) =>
    n ? wakingsDuring(n, await db.events.where('Start').aboveOrEqual(n.Start).toArray()) : [],
  [] as BabyEvent[], () => night);
  let adding = $state(false);

  const titles: Record<BabyEvent['Type'], string> = {
    Sleep: 'Sleep', NightWaking: 'Night waking', Feed: 'Feed', Solids: 'Solids', Note: 'Note', Diaper: 'Diaper',
    Water: 'Water'
  };
  const moods: WakeMood[] = ['Happy', 'Fussy', 'Crying'];
  const sides: Side[] = ['Left', 'Right'];

  function set(changes: Partial<BabyEvent>) {
    void updateEvent(guid, changes);
  }

  /** Changes the times. A sleep's wakings stay inside it. */
  function setTimes(changes: Partial<Pick<BabyEvent, 'Start' | 'End'>>) {
    void (e?.Type === 'Sleep' ? updateSleep(guid, changes) : updateEvent(guid, changes));
  }

  function setStart(start: number) {
    if (!e) return;
    // A sleep or waking keeps its end, so its start lands before it. A feed, solids or note moves whole.
    if (e.Type === 'Sleep' || e.Type === 'NightWaking') setTimes({ Start: startBefore(e.End ?? Date.now(), start) });
    else moveTo(start);
  }

  /** Moves the whole entry, keeping its length. */
  function moveTo(start: number) {
    if (!e) return;
    setTimes({ Start: start, End: e.End == null ? null : e.End + (start - e.Start) });
  }

  function setDate(start: number) {
    if (!e) return;
    moveTo(start);
    // The Day tab behind the sheet follows it, so it doesn't seem to vanish. Tonight, still running, is on today.
    nav.day = Math.min(dayOf({ ...e, Start: start }), startOfDay(Date.now()));
  }

  function setEnd(end: number) {
    if (!e) return;
    setTimes({ End: endAfter(e.Start, end) });
  }

  function remove() {
    if (!e || !confirm(`Delete this ${titles[e.Type].toLowerCase()}?`)) return;
    void deleteEvent(guid);
    close();
  }
</script>

{#snippet choices(label: string, options: [string, string][], value: string | null, onpick: (v: string | null) => void)}
  <div class="group">
    <div class="eyebrow">{label}</div>
    <div class="chips">
      {#each options as [option, text] (option)}
        <button class="chip" class:on={value === option} onclick={() => onpick(value === option ? null : option)}>
          {text}
        </button>
      {/each}
    </div>
  </div>
{/snippet}

{#snippet stepper(label: string, text: string, onstep: (direction: number) => void)}
  <div class="stepper">
    <span class="eyebrow">{label}</span>
    <button class="round-button" aria-label="{label} less" onclick={() => onstep(-1)}>−</button>
    <span class="serif step-value">{text}</span>
    <button class="round-button" aria-label="{label} more" onclick={() => onstep(1)}>+</button>
  </div>
{/snippet}

<Sheet>
  {#if e}
    <div class="heading">
      <div>
        <div class="screen-title">
          {e.Type === 'Sleep' ? (e.IsNight ? 'Night' : 'Nap') : e.FeedKind === 'Bottle' ? 'Bottle' : titles[e.Type]}
        </div>
        {#if e.LoggedBy}<div class="by">Logged by {e.LoggedBy}</div>{/if}
      </div>
      <TimeInput type="date" class="pill" value={e.Start} onchange={setDate} label="Date">{mediumDate(e.Start)}</TimeInput>
    </div>

    <div class="times">
      <TimeInput class="time" value={e.Start} onchange={setStart} label="Start time">
        <span class="time-label">{e.Type === 'Sleep' ? 'Fell asleep' : e.Type === 'Diaper' ? 'Changed' : e.Type === 'Water' ? 'Drank' : 'Started'}</span>
        <span class="time-value">{clockTime(e.Start)}</span>
      </TimeInput>
      {#if (e.Type === 'Sleep' || e.Type === 'NightWaking') && e.End != null}
        <TimeInput class="time" value={e.End} onchange={setEnd} label="End time">
          <span class="time-label">{e.Type === 'Sleep' ? 'Woke' : 'Back asleep'}</span>
          <span class="time-value">{clockTime(e.End)}</span>
        </TimeInput>
      {/if}
    </div>

    {#if night}
      <div class="group">
        <div class="eyebrow">Wakings</div>
        {#if wakings.value.length}
          <div class="wakings">
            {#each wakings.value as w (w.Guid)}
              <span>{w.End == null ? `Awake since ${clockTime(w.Start)}` : clockRange(w.Start, w.End)}</span>
            {/each}
          </div>
        {/if}
        {#if adding}
          <AddWaking sleep={night} {now} onclose={() => (adding = false)} />
        {:else}
          <button class="pill add-waking" onclick={() => (adding = true)}>Add a waking</button>
        {/if}
      </div>
    {/if}

    {#if e.Type === 'Sleep'}
      {@render choices('Kind', [['nap', 'Nap'], ['night', 'Night']], e.IsNight ? 'night' : 'nap',
        v => v && set({ IsNight: v === 'night' }))}
      {@render choices('Where', Object.entries(locationText), e.SleepLocation,
        v => set({ SleepLocation: v as SleepLocation | null }))}
      {@render choices('Fell asleep', onsetChoices(), e.SleepOnset, v => set({ SleepOnset: v as SleepOnset | null }))}
      {@render choices('Woke up', moods.map(m => [m, m]), e.WakeMood, v => set({ WakeMood: v as WakeMood | null }))}
    {:else if e.Type === 'NightWaking'}
      {@render choices('Back to sleep by', settleChoices(), e.SettledBy, v => set({ SettledBy: v as SettledBy | null }))}
    {:else if e.Type === 'Feed' && e.FeedKind === 'Bottle'}
      {@render stepper('Amount', `${e.BottleOz ?? 0} oz`, d => set({ BottleOz: Math.max(0, (e.BottleOz ?? 0) + d / 2) }))}
    {:else if e.Type === 'Feed'}
      <SideTimes feed={e} {now} />
      {@render choices('Started on', sides.map(s => [s, s]), e.StartSide, v => set({ StartSide: v as Side | null }))}
    {:else if e.Type === 'Solids'}
      <div class="group">
        <div class="eyebrow">Foods · tap to remove</div>
        <div class="chips">
          {#each e.Foods as food (food)}
            <button class="chip on" onclick={() => set({ Foods: e.Foods.filter(f => f !== food) })}>{food}</button>
          {/each}
        </div>
      </div>
      {@render choices('How much', Object.entries(amountText), e.SolidAmount,
        v => set({ SolidAmount: v as SolidAmount | null }))}
    {:else if e.Type === 'Diaper'}
      {@render choices('Diaper', Object.entries(diaperText), e.DiaperKind, v => set({ DiaperKind: v as DiaperKind | null }))}
    {:else if e.Type === 'Water'}
      <NumberStepper label="Amount" name="Water ounces" unit="oz" value={e.WaterOz ?? 0} max={maxWaterOz}
        onset={oz => set({ WaterOz: oz })} />
    {/if}

    <div class="group">
      <div class="eyebrow">Note</div>
      <textarea rows="2" aria-label="Note" value={e.Text} onchange={ev => set({ Text: ev.currentTarget.value.trim() })}
        placeholder="Add a note"></textarea>
    </div>

    <div class="actions">
      <button class="delete" onclick={remove}>Delete</button>
      <button class="primary-dark" onclick={close}>Done</button>
    </div>
  {/if}
</Sheet>

<style>
  .heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }

  .by {
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }

  .stepper {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .stepper .eyebrow {
    flex: 1;
  }

  .step-value {
    min-width: 72px;
    text-align: center;
    font-size: 20px;
    font-weight: 600;
  }

  .wakings {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    font-size: 15px;
    font-weight: 700;
  }

  .add-waking {
    align-self: flex-start;
  }

  textarea {
    width: 100%;
    border-radius: 16px;
    border: 1px solid var(--line);
    background: var(--ground);
    padding: 12px 14px;
    font-size: 16px;
    font-weight: 600;
    resize: none;
    outline: 0;
  }

  .actions {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 10px;
  }
</style>
