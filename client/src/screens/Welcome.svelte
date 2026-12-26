<script lang="ts">
  import BabyCard from '../components/BabyCard.svelte';
  import DiapersCard from '../components/DiapersCard.svelte';
  import Icon from '../components/Icon.svelte';
  import SleepPlanCard from '../components/SleepPlanCard.svelte';
  import { finishWelcome } from '../lib/auth.ts';
  import { db, type Settings } from '../lib/db.ts';
  import { settingsGuid } from '../lib/family.ts';
  import { live } from '../lib/state.svelte.ts';

  // A new log's first screen: Settings' cards for what Ned can't guess. Each saves as it changes, so nothing is
  // required, and Start only moves on to Home.
  const row = live(guid => db.settings.get(guid), undefined as Settings | undefined, settingsGuid);
</script>

<div class="welcome">
  <div class="screen">
    <div class="brand">
      <Icon name="sprig" size={56} stroke="var(--moss)" width={1.3} />
      <h1 class="serif">Welcome</h1>
      <p>A few things to start with. You can change any of them later in Settings.</p>
    </div>

    <BabyCard row={row.value} />
    <SleepPlanCard row={row.value} title="Nights" keys={['NightStartMinutes', 'NightEndMinutes']}
      note="Ned suggests bedtime from these, and turns dim and warm between them." />
    <DiapersCard row={row.value} />

    <button class="primary-dark" onclick={finishWelcome}>Start</button>
  </div>
</div>

<style>
  .welcome {
    position: fixed;
    inset: 0;
    z-index: 20;
    overflow-y: auto;
    background: var(--ground);
  }

  .brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 6px;
    padding: 24px 0 4px;
  }

  h1 {
    margin: 0;
    font-size: 40px;
    font-weight: 600;
  }

  p {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.4;
  }
</style>
