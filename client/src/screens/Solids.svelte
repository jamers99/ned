<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import TimeInput from '../components/TimeInput.svelte';
  import { addSolids, setFoodCategory } from '../lib/actions.ts';
  import { db, type Food, type FoodCategory, type SolidAmount } from '../lib/db.ts';
  import { foodPresets, presetCategory } from '../lib/foods.ts';
  import Overlay from '../components/Overlay.svelte';
  import { pop } from '../lib/motion.ts';
  import { close } from '../lib/nav.svelte.ts';
  import { clock, live } from '../lib/state.svelte.ts';
  import { clock as clockTime, startBefore } from '../lib/time.ts';

  const known = live(() => db.foods.toArray(), [] as Food[]);
  const foods = $derived(known.value.filter(f => !f.Deleted).sort((a, b) => (b.LastUsedAt ?? 0) - (a.LastUsedAt ?? 0)));

  let query = $state('');
  let search: HTMLInputElement;
  let tab = $state<FoodCategory>('Fruit');
  let selected = $state<string[]>([]);
  // The food held down, whose category pills are showing.
  let moving = $state<string | null>(null);
  let amount = $state<SolidAmount | null>(null);
  // Follows the clock until a time is picked; a time later than now means yesterday.
  let picked = $state<number | null>(null);
  const at = $derived(picked ?? clock.now);

  const amounts: [SolidAmount, string][] = [['Taste', 'A taste'], ['Some', 'Some'], ['All', 'All of it']];

  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const isSelected = (name: string) => selected.some(s => same(s, name));
  const unique = (names: string[]) => names.filter((n, i) => names.findIndex(m => same(m, n)) === i);

  const categoryOf = (name: string) => foods.find(f => same(f.Name, name))?.Category ?? presetCategory(name);
  const recents = $derived(foods.filter(f => f.LastUsedAt).slice(0, 6).map(f => f.Name));
  const allNames = $derived(unique([...foods.map(f => f.Name), ...Object.values(foodPresets).flat()]));
  // Added foods that aren't presets go under Other, shown once there are any.
  const categories = [...Object.keys(foodPresets), 'Other'] as FoodCategory[];
  const tabs = $derived(categories.filter(c => c !== 'Other' || foods.some(f => f.Category === 'Other')));
  const tabNames = $derived(unique([...Object.values(foodPresets).flat(), ...foods.map(f => f.Name)])
    .filter(n => categoryOf(n) === tab));
  const matches = $derived(query.trim() ? allNames.filter(n => n.toLowerCase().includes(query.trim().toLowerCase())) : []);
  const canAdd = $derived(query.trim() !== '' && !allNames.some(n => same(n, query)));

  // Holding a food shows its category pills; the click that ends the hold doesn't toggle it.
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let held = false;
  function hold(name: string) {
    held = false;
    holdTimer = setTimeout(() => ((held = true), (moving = name)), 450);
  }
  const release = () => clearTimeout(holdTimer);

  function move(category: FoodCategory) {
    if (moving && category !== categoryOf(moving)) void setFoodCategory(moving, category);
    if (!query.trim()) tab = category;
    moving = null;
  }

  function toggle(name: string) {
    selected = isSelected(name) ? selected.filter(s => !same(s, name)) : [...selected, name];
  }

  // Picking from the search clears it and keeps the keyboard up for the next food.
  function pick(name: string) {
    toggle(name);
    query = '';
    search.focus();
  }

  function save() {
    if (selected.length === 0) return;
    void addSolids(selected.map(name => ({ name, category: categoryOf(name) })), amount, at);
    close();
  }
</script>

{#snippet chip(name: string, onpick = toggle)}
  <button class="chip" class:on={isSelected(name)} class:held={moving === name}
    onclick={() => (held ? (held = false) : onpick(name))} oncontextmenu={e => e.preventDefault()}
    onpointerdown={() => hold(name)} onpointerup={release} onpointercancel={release} onpointerleave={release}>
    {#if isSelected(name)}<Icon name="check" size={14} width={3} />{/if}{name}
  </button>
{/snippet}

{#snippet picker(name: string)}
  <div class="eyebrow">Move “{name}” to</div>
  <div class="tabs">
    {#each categories as category (category)}
      <button class:on={categoryOf(name) === category} onclick={() => move(category)}>{category}</button>
    {/each}
  </div>
{/snippet}

<Overlay title="Solids">
  <label class="search">
    <Icon name="search" size={18} stroke="var(--muted)" width={2} />
    <input placeholder="Find or add a food" aria-label="Find or add a food" bind:value={query} bind:this={search}
      enterkeyhint="done" onkeydown={e => e.key === 'Enter' && canAdd && pick(query.trim())} />
  </label>

  {#if query.trim()}
    <!-- Taps don't take focus from the search, so the keyboard stays open. -->
    <div class="chips" role="presentation" onmousedown={e => e.preventDefault()}>
      {#each matches as name (name)}{@render chip(name, pick)}{/each}
      {#if canAdd}
        <button class="chip add" onclick={() => pick(query.trim())}><Icon name="plus" size={14} width={2.4} />Add “{query.trim()}”</button>
      {/if}
    </div>
    {#if moving}<section class="group">{@render picker(moving)}</section>{/if}
  {:else}
    {#if recents.length}
      <section class="group">
        <div class="eyebrow">Recent</div>
        <div class="chips">{#each recents as name (name)}{@render chip(name)}{/each}</div>
      </section>
    {/if}

    <section class="group">
      {#if moving}
        {@render picker(moving)}
      {:else}
        <div class="tabs">
          {#each tabs as name (name)}
            <button class:on={tab === name} onclick={() => (tab = name)}>{name}</button>
          {/each}
        </div>
      {/if}
      <div class="chips presets">{#each tabNames as name (name)}{@render chip(name)}{/each}</div>
    </section>
  {/if}

  {#if selected.length}
    <section class="group">
      <div class="eyebrow">Chosen</div>
      <div class="chips">{#each selected as name (name)}<span class="chosen" in:pop>{@render chip(name)}</span>{/each}</div>
    </section>
  {/if}

  <section class="group">
    <div class="eyebrow">How much · optional</div>
    <div class="amounts">
      {#each amounts as [value, text] (value)}
        <button class:on={amount === value} onclick={() => (amount = amount === value ? null : value)}>{text}</button>
      {/each}
    </div>
  </section>

  <div class="when">
    <TimeInput class="pill" value={at} onchange={t => (picked = startBefore(Date.now(), t))} label="Solids time">
      At {clockTime(at)}
    </TimeInput>
  </div>

  <button class="primary-dark save" disabled={selected.length === 0} onclick={save}>
    {selected.length ? `Save · ${selected.length} ${selected.length === 1 ? 'food' : 'foods'}` : 'Save'}
  </button>
</Overlay>

<style>
  .when {
    display: flex;
    justify-content: center;
  }

  .search {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 50px;
    padding: 0 16px;
    border-radius: 16px;
    border: 1px solid var(--line);
    background: var(--surface);
  }

  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 16px;
    font-weight: 600;
  }

  .search input::placeholder {
    color: var(--placeholder);
  }

  .chip {
    -webkit-touch-callout: none;
    user-select: none;
  }

  .chip.held {
    outline: 2px solid var(--ink);
    outline-offset: 2px;
  }

  .chosen {
    display: inline-flex;
  }

  .presets .chip:not(.on) {
    border-style: dashed;
    border-color: var(--line-strong);
    background: transparent;
  }

  .add {
    border-style: dashed;
    color: var(--terra-text);
  }

  .tabs {
    display: flex;
    gap: 6px;
  }

  .tabs button {
    flex: 1;
    height: 44px;
    border-radius: 12px;
    border: 0;
    background: var(--track);
    color: var(--muted);
    font-size: 14px;
    font-weight: 700;
  }

  .tabs button.on {
    background: var(--ink);
    color: var(--surface);
    font-weight: 800;
  }

  .amounts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  .amounts button {
    height: 46px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
    font-size: 14px;
    font-weight: 700;
  }

  .amounts button.on {
    border-color: transparent;
    background: var(--moss);
    color: var(--on-moss);
    font-weight: 800;
  }

  .save {
    margin-top: auto;
  }
</style>
