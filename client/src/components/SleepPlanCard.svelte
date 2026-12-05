<script lang="ts">
  import { updateSettings } from '../lib/actions.ts';
  import { baby, verb } from '../lib/baby.svelte.ts';
  import type { Settings } from '../lib/db.ts';
  import { targetsFrom, type SleepTargets } from '../lib/sleep.ts';
  import { atMinuteOfDay, clock, duration, minute } from '../lib/time.ts';

  // The sleep targets, each stepped with − and +. The welcome shows only the night range.
  type Target = keyof SleepTargets;
  let { row, title, note, keys }: { row: Settings | undefined; title: string; note: string; keys?: Target[] } = $props();

  const targets = $derived(targetsFrom(row));
  const time = (v: number) => clock(atMinuteOfDay(0, v));
  const length = (v: number) => duration(v * minute);

  const all: { key: Target; label: string; help?: string; step: number; show: (v: number) => string }[] = $derived([
    { key: 'NapsPerDay', label: 'Naps a day', step: 1, show: String },
    { key: 'NapWakeWindowMinutes', label: 'Awake before a nap', step: 5, show: length,
      help: `How long ${baby.they} can stay up before a nap.` },
    { key: 'BedtimeWakeWindowMinutes', label: 'Awake before bed', step: 5, show: length,
      help: `How long ${baby.they} can stay up after ${baby.their} last nap before bed.` },
    { key: 'NightStartMinutes', label: 'Bedtime', step: 15, show: time,
      help: `When ${baby.they} usually ${verb('goes', 'go')} down for the night.` },
    { key: 'NightEndMinutes', label: 'Morning', step: 15, show: time,
      help: `When ${baby.they} usually ${verb('starts', 'start')} the day.` }
  ]);
  const rows = $derived(keys ? all.filter(r => keys.includes(r.key)) : all);

  const isTime = (key: Target) => key === 'NightStartMinutes' || key === 'NightEndMinutes';

  function step(key: Target, by: number) {
    const value = targets[key] + by;
    const day = 24 * 60;
    void updateSettings({ [key]: isTime(key) ? (value + day) % day : Math.max(key === 'NapsPerDay' ? 0 : 5, value) });
  }
</script>

<section class="card setting-card">
  <div>
    <div class="eyebrow">{title}</div>
    <p class="help">{note}</p>
  </div>
  {#each rows as { key, label, help, step: size, show } (key)}
    <div class="setting">
      <div class="row">
        <span>{label}</span>
        <button class="round-button" aria-label="{label} less" onclick={() => step(key, -size)}>−</button>
        <span class="value serif">{show(targets[key])}</span>
        <button class="round-button" aria-label="{label} more" onclick={() => step(key, size)}>+</button>
      </div>
      {#if help}<p class="help">{help}</p>{/if}
    </div>
  {/each}
</section>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
  }

  .row > span:first-child {
    flex: 1;
  }

  .setting + .setting {
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }

  .value {
    min-width: 84px;
    text-align: center;
    font-size: 18px;
  }
</style>
