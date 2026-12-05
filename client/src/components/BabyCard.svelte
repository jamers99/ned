<script lang="ts">
  import { updateSettings } from '../lib/actions.ts';
  import type { Pronouns, Settings } from '../lib/db.ts';
  import { toDateInput } from '../lib/time.ts';

  // Who the app is about: the name, birth date and pronouns. Settings and the welcome both show it.
  let { row }: { row: Settings | undefined } = $props();

  const pronounChoices: [Pronouns, string][] = [['She', 'She / her'], ['He', 'He / him'], ['They', 'They / them']];
  const pronouns = $derived(row?.BabyPronouns ?? 'They');

  function rename(event: Event) {
    const name = (event.currentTarget as HTMLInputElement).value.trim();
    if (name !== (row?.BabyName ?? '')) void updateSettings({ BabyName: name });
  }
</script>

<section class="card setting-card">
  <div class="eyebrow">Your baby</div>
  <label class="name">
    <span>Name</span>
    <input value={row?.BabyName ?? ''} placeholder="Baby" autocapitalize="words" autocomplete="off"
      enterkeyhint="done" onchange={rename} onkeydown={e => e.key === 'Enter' && e.currentTarget.blur()} />
  </label>
  <label class="name">
    <span>Born</span>
    <input type="date" value={row?.BabyBirthDate ?? ''} max={toDateInput(Date.now())}
      onchange={e => updateSettings({ BabyBirthDate: e.currentTarget.value })} />
  </label>
  <div class="chips" role="group" aria-label="Pronouns">
    {#each pronounChoices as [value, text] (value)}
      <button class="chip" class:on={pronouns === value} aria-pressed={pronouns === value}
        onclick={() => updateSettings({ BabyPronouns: value })}>{text}</button>
    {/each}
  </div>
</section>

<style>
  .name {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 15px;
  }

  .name span {
    min-width: 44px;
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
</style>
