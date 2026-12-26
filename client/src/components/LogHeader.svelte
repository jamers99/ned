<script lang="ts">
  import { clock } from '../lib/state.svelte.ts';
  import { clock as clockTime, startBefore } from '../lib/time.ts';
  import TimeInput from './TimeInput.svelte';

  // The top of a sheet that logs one thing: its title, and when it happened.
  // `picked` is null, meaning now, until a time is picked; a time later than now means yesterday.
  let { title, label, picked = $bindable() }: { title: string; label: string; picked: number | null } = $props();
</script>

<div class="screen-header">
  <span class="screen-title">{title}</span>
  <TimeInput class="pill" value={picked ?? clock.now} onchange={t => (picked = startBefore(Date.now(), t))} {label}>
    {picked == null ? 'Now' : clockTime(picked)} · change
  </TimeInput>
</div>
