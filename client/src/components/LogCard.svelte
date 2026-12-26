<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte';

  // A quiet card that opens a log sheet and says when that was last logged. Two in a row are `stacked`: the icon
  // sits above the text, which gets two lines.
  let { icon, stroke = 'var(--muted)', label, meta, stacked = false, class: className = '', onclick }: {
    icon: IconName;
    stroke?: string;
    label: string;
    meta?: string;
    stacked?: boolean;
    class?: string;
    onclick: () => void;
  } = $props();
</script>

<button class="card log {className}" class:stacked {onclick}>
  <Icon name={icon} {stroke} />
  <span class="log-text">
    <span class="log-label">{label}</span>
    {#if meta}<span class="log-meta">{meta}</span>{/if}
  </span>
</button>

<style>
  .log {
    flex: 1;
    min-width: 0;
    min-height: 64px;
    padding: 10px 18px;
    border-radius: 22px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }

  .log-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .log-label {
    font-size: 15px;
    font-weight: 800;
  }

  .log-meta {
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .stacked {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 12px 14px;
  }

  .stacked .log-text {
    align-self: stretch;
  }

  .stacked .log-meta {
    white-space: normal;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
</style>
