<script lang="ts">
  import type { Snippet } from 'svelte';
  import { open } from '../lib/nav.svelte.ts';
  import { clock, live, status } from '../lib/state.svelte.ts';
  import { lastSyncedText, oldestUnpushed, syncIsStale } from '../lib/sync.ts';
  import Icon from './Icon.svelte';

  // The top right of Home and Mom: the sync cloud, a tab's own button if it has one, then Settings.
  let { children }: { children?: Snippet } = $props();

  // A quiet cloud beside Settings that only stands out when the other phone may be missing something.
  const unpushed = live(oldestUnpushed, null);
  const stale = $derived(syncIsStale(unpushed.value, clock.now));
  const synced = $derived(lastSyncedText(clock.now));
  // While a sync is moving data, an arrow inside the cloud says which way.
  const moving = $derived(status.direction === 'up' ? 'Uploading changes' : status.direction === 'down' ? 'Downloading changes' : '');
</script>

<div class="header-buttons">
  {#if status.user}
    <button class="sync" class:stale class:moving={moving !== ''}
      aria-label={moving || (stale ? `Not synced. ${synced}` : synced)} onclick={() => open({ kind: 'settings' })}>
      <Icon name={status.direction === 'up' ? 'cloudUp' : status.direction === 'down' ? 'cloudDown' : 'cloud'}
        size={18} width={stale ? 2 : 1.5} />
      {#if stale}<span class="stale-dot"></span>{/if}
    </button>
  {/if}
  {@render children?.()}
  <button class="round-button" aria-label="Settings" onclick={() => open({ kind: 'settings' })}>
    <Icon name="sliders" size={20} />
  </button>
</div>

<style>
  .header-buttons {
    display: flex;
    align-items: center;
  }

  .header-buttons :global(.round-button + .round-button) {
    margin-left: 8px;
  }

  .sync {
    position: relative;
    width: 44px;
    height: 44px;
    border: 0;
    background: none;
    color: var(--muted);
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.7;
  }

  .sync.moving {
    opacity: 1;
  }

  .sync.stale {
    opacity: 1;
    color: var(--terra-text);
  }

  .stale-dot {
    position: absolute;
    top: 10px;
    right: 8px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--terra);
  }
</style>
