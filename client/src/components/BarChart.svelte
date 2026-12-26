<script lang="ts">
  // One bar per row, the last one highlighted. `inner` fills part of a bar (0–1). A parent can recolor the bars
  // with --bar and --bar-latest.
  let { rows, empty = '', digits = 1 }: {
    rows: { label: string; value: number; inner?: number }[];
    /** Shown in place of the chart when there are no rows. */
    empty?: string;
    digits?: number;
  } = $props();

  const max = $derived(Math.max(1, ...rows.map(r => r.value)));
</script>

{#if rows.length}
  <div class="bars">
    {#each rows as r, i (r.label + i)}
      <div class="bar-column">
        <span class="bar-value">{r.value.toFixed(digits)}</span>
        <div class="bar" class:latest={i === rows.length - 1} style:height="{(r.value / max) * 118}px">
          {#if r.inner}<div class="inner" style:height="{r.inner * 100}%"></div>{/if}
        </div>
        <span class="bar-label">{r.label}</span>
      </div>
    {/each}
  </div>
{:else}
  <div class="empty">{empty}</div>
{/if}

<style>
  .bars {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    height: 170px;
  }

  .bar-column {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    height: 100%;
  }

  .bar-value {
    font-size: 11px;
    font-weight: 800;
    color: var(--moss-deep);
  }

  .bar {
    width: 100%;
    max-width: 36px;
    min-height: 4px;
    border-radius: 8px 8px 4px 4px;
    background: var(--bar, var(--moss-bar));
    display: flex;
    align-items: flex-end;
    overflow: hidden;
  }

  .bar.latest {
    background: var(--bar-latest, var(--moss));
  }

  .inner {
    width: 100%;
    background: var(--moss-deep);
  }

  .bar-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
  }

  .empty {
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
  }
</style>
