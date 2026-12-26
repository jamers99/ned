<script lang="ts">
  import { updateSettings } from '../lib/actions.ts';
  import type { Settings } from '../lib/db.ts';

  // Diapers show nowhere until this is on.
  let { row }: { row: Settings | undefined } = $props();
  const on = $derived(row?.TrackDiapers ?? false);
</script>

<section class="card setting-card">
  <div>
    <div class="eyebrow">Diapers</div>
    <p class="help">A Diaper button on Home, to log wet and dirty ones.</p>
  </div>
  <div class="chips" role="group" aria-label="Track diapers">
    <button class="chip" class:on aria-pressed={on} onclick={() => updateSettings({ TrackDiapers: true })}>On</button>
    <button class="chip" class:on={!on} aria-pressed={!on} onclick={() => updateSettings({ TrackDiapers: false })}>Off</button>
  </div>
</section>
