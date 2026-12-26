<script lang="ts">
  // A number to step one at a time, or tap and type.
  let { label, name, unit, value, max, onset, onstep = direction => onset(Math.max(0, value + direction)) }: {
    label: string;
    /** What the typed number is, for screen readers: "Left minutes". */
    name: string;
    unit: string;
    value: number;
    max: number;
    onset: (value: number) => void;
    onstep?: (direction: number) => void;
  } = $props();

  // While the number is being typed it holds still, so a running timer's tick doesn't overwrite it.
  let held = $state<number | null>(null);

  function typed(input: HTMLInputElement) {
    const number = Number.parseFloat(input.value.replace(',', '.'));
    if (Number.isFinite(number) && number >= 0 && number <= max) onset(Math.round(number * 10) / 10);
    else input.value = String(held ?? value);
  }

  function focus(input: HTMLInputElement) {
    held = value;
    input.select();
  }
</script>

<div class="stepper">
  <span class="eyebrow">{label}</span>
  <button class="round-button" aria-label="{label} less" onclick={() => onstep(-1)}>−</button>
  <label class="number serif">
    <input type="text" inputmode="decimal" enterkeyhint="done" aria-label={name} value={held ?? value}
      onfocus={e => focus(e.currentTarget)}
      onblur={() => (held = null)}
      onchange={e => typed(e.currentTarget)}
      onkeydown={e => e.key === 'Enter' && e.currentTarget.blur()} />
    <span class="unit">{unit}</span>
  </label>
  <button class="round-button" aria-label="{label} more" onclick={() => onstep(1)}>+</button>
</div>

<style>
  .stepper {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .stepper .eyebrow {
    flex: 1;
  }

  .number {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 4px;
    min-width: 92px;
    min-height: 44px;
    padding: 0 10px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--ground);
    cursor: text;
  }

  input {
    width: 4ch;
    border: 0;
    padding: 8px 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 20px;
    font-weight: 600;
    text-align: right;
    outline: 0;
  }

  .unit {
    font-family: var(--sans);
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }
</style>
