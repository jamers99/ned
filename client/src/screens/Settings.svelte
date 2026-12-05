<script lang="ts">
  import BabyCard from '../components/BabyCard.svelte';
  import DiapersCard from '../components/DiapersCard.svelte';
  import Overlay from '../components/Overlay.svelte';
  import SleepPlanCard from '../components/SleepPlanCard.svelte';
  import { baby, capital } from '../lib/baby.svelte.ts';
  import { signOut } from '../lib/auth.ts';
  import { db, getMeta, syncedTables, type Settings } from '../lib/db.ts';
  import { settingsGuid } from '../lib/family.ts';
  import { diagnostics } from '../lib/diagnostics.svelte.ts';
  import { exportData } from '../lib/export.ts';
  import { close, open } from '../lib/nav.svelte.ts';
  import { live, status } from '../lib/state.svelte.ts';
  import { lastSyncedText, syncNow } from '../lib/sync.ts';

  const row = live(guid => db.settings.get(guid), undefined as Settings | undefined, settingsGuid);

  // The debug panel: what is waiting to push and how far each table has pulled.
  const tables = live(() => Promise.all(syncedTables.map(async table => ({
    table,
    rows: await db[table].count(),
    dirty: await db[table].where('dirty').above(0).count(),
    cursor: (await getMeta<number>(`cursor:${table}`)) ?? 0
  }))), []);

  async function leave() {
    const clearData = confirm('Also erase the data on this phone? Choose Cancel to keep it.');
    await signOut(clearData);
    close();
  }
</script>

<Overlay title="Settings">
  <BabyCard row={row.value} />
  <DiapersCard row={row.value} />
  <SleepPlanCard row={row.value} title="{capital(baby.their)} sleep plan"
    note="Used to suggest when {baby.their} next nap or bedtime is." />

  {#if status.user && status.inviteCode}
    <section class="card setting-card">
      <div>
        <div class="eyebrow">Invite your partner</div>
        <p class="help">On their phone, they choose Create account and enter this code, so you share one log.</p>
      </div>
      <div class="code serif">{status.inviteCode}</div>
    </section>
  {/if}

  <section class="card setting-card">
    <div class="eyebrow">Sync</div>
    <div class="status">
      {#if !status.user}
        On this phone only — <button class="inline" onclick={() => open({ kind: 'signin' })}>sign in to sync</button>
      {:else if status.needsSignIn}
        Signed out — <button class="inline" onclick={() => open({ kind: 'signin' })}>sign in to sync</button>
      {:else}
        {status.syncing ? 'Syncing…' : lastSyncedText(Date.now())}
      {/if}
    </div>
    {#if status.error}<div class="error">{status.error}</div>{/if}
    <table>
      <thead><tr><th>Table</th><th>Rows</th><th>To push</th><th>Pulled to</th></tr></thead>
      <tbody>
        {#each tables.value as t (t.table)}
          <tr>
            <td>{t.table}</td>
            <td>{t.rows}</td>
            <td>{t.dirty}</td>
            <td>{t.cursor ? new Date(t.cursor).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <button class="chip" onclick={() => syncNow()}>Sync now</button>
  </section>

  <section class="card setting-card">
    <div>
      <div class="eyebrow">Your data</div>
      <p class="help">Everything logged on this phone as a CSV file, for a spreadsheet or another app.</p>
    </div>
    <button class="chip" onclick={() => exportData()}>Export data</button>
  </section>

  <section class="card setting-card">
    <div class="eyebrow">Diagnostics</div>
    {#each diagnostics.log as entry, i (i)}
      <div class="diagnostic">
        {new Date(entry.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })} ·
        {entry.message}
      </div>
    {:else}
      <div class="diagnostic">Nothing yet.</div>
    {/each}
  </section>

  {#if status.user}
    <section class="card setting-card">
      <div class="eyebrow">Signed in as {status.user}</div>
      <button class="chip" onclick={leave}>Sign out</button>
    </section>
  {/if}

  <div class="version">
    Version {new Date(__BUILD_TIME__).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
  </div>
</Overlay>

<style>
  .code {
    font-size: 30px;
    font-weight: 600;
    letter-spacing: 0.06em;
    user-select: all;
  }

  .status {
    font-size: 15px;
  }

  .inline {
    border: 0;
    background: none;
    padding: 0;
    color: var(--terra-text);
    font-weight: 800;
    text-decoration: underline;
  }

  .error {
    color: var(--terra-text);
    font-size: 13px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }

  th {
    text-align: left;
    color: var(--muted);
    font-weight: 800;
  }

  td,
  th {
    padding: 4px 0;
  }

  .chip {
    align-self: flex-start;
  }

  .diagnostic {
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
    overflow-wrap: anywhere;
  }

  .version {
    text-align: center;
    font-size: 12px;
    color: var(--muted);
  }
</style>
