<script lang="ts">
  import NumberStepper from './NumberStepper.svelte';
  import { setSideSeconds } from '../lib/actions.ts';
  import type { BabyEvent } from '../lib/db.ts';
  import { sideSeconds } from '../lib/describe.ts';

  // How long she nursed on each side, in minutes. Used in a feed's edit sheet and in the Feed drawer, where a
  // running side keeps counting.
  let { feed, now }: { feed: BabyEvent; now: number } = $props();
</script>

{#each ['Left', 'Right'] as const as side (side)}
  <NumberStepper label={side} name="{side} minutes" unit="min" max={240}
    value={Math.floor(sideSeconds(feed, side, now) / 60)}
    onset={minutes => setSideSeconds(feed, side, minutes * 60)}
    onstep={direction => setSideSeconds(feed, side, sideSeconds(feed, side, Date.now()) + direction * 60)} />
{/each}
