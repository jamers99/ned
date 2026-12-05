<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import { updateSettings } from '../lib/actions.ts';
  import type { Pronouns } from '../lib/db.ts';
  import { defaultTargets } from '../lib/sleep.ts';
  import { atMinuteOfDay, clock, toDateInput } from '../lib/time.ts';
  import { finishWelcome } from '../lib/welcome.ts';

  // A new log's first screen: a few things Ned can't guess. Each one is in Settings later, so nothing is required.
  let name = $state('');
  let born = $state('');
  let pronouns = $state<Pronouns>('They');
  let nightStart = $state(defaultTargets.NightStartMinutes);
  let nightEnd = $state(defaultTargets.NightEndMinutes);
  let diapers = $state(false);

  const pronounChoices: [Pronouns, string][] = [['She', 'She / her'], ['He', 'He / him'], ['They', 'They / them']];
  const time = (minutes: number) => clock(atMinuteOfDay(0, minutes));
  const step = (minutes: number, by: number) => (minutes + by + 24 * 60) % (24 * 60);

  async function start() {
    await updateSettings({
      BabyName: name.trim(), BabyBirthDate: born, BabyPronouns: pronouns, NightStartMinutes: nightStart, NightEndMinutes: nightEnd,
      TrackDiapers: diapers
    });
    await finishWelcome();
  }
</script>

{#snippet timeRow(label: string, value: number, set: (minutes: number) => void)}
  <div class="row">
    <span>{label}</span>
    <button class="round-button" aria-label="{label} earlier" onclick={() => set(step(value, -15))}>−</button>
    <span class="value serif">{time(value)}</span>
    <button class="round-button" aria-label="{label} later" onclick={() => set(step(value, 15))}>+</button>
  </div>
{/snippet}

<div class="welcome">
  <div class="screen">
    <div class="brand">
      <Icon name="sprig" size={56} stroke="var(--moss)" width={1.3} />
      <h1 class="serif">Welcome</h1>
      <p>A few things to start with. You can change any of them later in Settings.</p>
    </div>

    <section class="card group">
      <div class="eyebrow">Your baby</div>
      <label class="name">
        <span>Name</span>
        <input bind:value={name} placeholder="Baby" autocapitalize="words" autocomplete="off" enterkeyhint="done"
          onkeydown={e => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <label class="name">
        <span>Born</span>
        <input type="date" bind:value={born} max={toDateInput(Date.now())} />
      </label>
      <div class="chips" role="group" aria-label="Pronouns">
        {#each pronounChoices as [value, text] (value)}
          <button class="chip" class:on={pronouns === value} aria-pressed={pronouns === value}
            onclick={() => (pronouns = value)}>{text}</button>
        {/each}
      </div>
    </section>

    <section class="card group">
      <div>
        <div class="eyebrow">Nights</div>
        <p class="help">Ned suggests bedtime from these, and turns dim and warm between them.</p>
      </div>
      {@render timeRow('Bedtime', nightStart, v => (nightStart = v))}
      {@render timeRow('Morning', nightEnd, v => (nightEnd = v))}
    </section>

    <section class="card group">
      <div>
        <div class="eyebrow">Diapers</div>
        <p class="help">Adds a Diaper button to log wet and dirty ones.</p>
      </div>
      <div class="chips" role="group" aria-label="Track diapers">
        <button class="chip" class:on={diapers} aria-pressed={diapers} onclick={() => (diapers = true)}>Track diapers</button>
        <button class="chip" class:on={!diapers} aria-pressed={!diapers} onclick={() => (diapers = false)}>Not now</button>
      </div>
    </section>

    <button class="primary-dark" onclick={start}>Start</button>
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

  .group {
    padding: 18px;
    gap: 12px;
  }

  .help {
    margin-top: 4px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
  }

  .name,
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 15px;
  }

  .name input {
    flex: 1;
    min-width: 0;
    height: 48px;
    padding: 0 14px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--ground);
    color: var(--ink);
    font-size: 17px;
    outline: 0;
  }

  .row > span:first-child {
    flex: 1;
  }

  .value {
    min-width: 84px;
    text-align: center;
    font-size: 18px;
  }
</style>
