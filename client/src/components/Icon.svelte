<script lang="ts" module>
  const paths = {
    sprig: 'M2 20C8 16 14 10 22 3M9 14c-3 0-5-2-5-5 3 0 5 2 5 5zM14 9c-1-3 0-6 3-7 1 3 0 6-3 7zM15 12c3-1 6 0 7 3-3 1-6 0-7-3z',
    sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
    moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
    moonStar: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5zM17 3l.5 1.5L19 5l-1.5.5L17 7l-.5-1.5L15 5l1.5-.5z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    drop: 'M12 21c4 0 7-3 7-7 0-4-4-9-7-11-3 2-7 7-7 11 0 4 3 7 7 7z',
    bowl: 'M4 11h16a8 8 0 0 1-16 0zM9 8c0-2 1-3 3-4M15 8c0-1.5-.5-2.5-1.5-3',
    pencil: 'M4 20h4L19 9l-4-4L4 16z',
    pill: 'M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7zM8.5 8.5l7 7',
    pump: 'M8 11h8v8a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM10 11V8.5L6 3M10 8.5h4l4-5.5M8 16h8',
    diaper: 'M3 7h18v3.5a9 8.5 0 0 1-18 0zM3 11c3 0 5 2.5 5 6.5M21 11c-3 0-5 2.5-5 6.5',
    house: 'M4 11l8-7 8 7v9h-5.5v-5.5h-5V20H4z',
    heart: 'M12 20c-4.5-3-8-6.3-8-10.3a4.2 4.2 0 0 1 8-2.1 4.2 4.2 0 0 1 8 2.1c0 4-3.5 7.3-8 10.3z',
    bottle: 'M9.5 3h5v3l2 2.5V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V8.5l2-2.5zM7.5 13c1.5-1 3-1 4.5 0s3 1 4.5 0',
    list: 'M5 5h14M5 12h14M5 19h9',
    bars: 'M5 19V11M12 19V5M19 19v-6',
    close: 'M6 6l12 12M18 6L6 18',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    check: 'M5 12l5 5 9-10',
    search: 'M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM20 20l-4-4',
    share: 'M12 14V3M8 7l4-4 4 4M8 10H6v11h12V10h-2',
    plus: 'M12 5v14M5 12h14',
    ruler: 'M4 16L16 4l4 4L8 20zM8 12l2 2M11 9l2 2M14 6l2 2',
    cloud: 'M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 9.6 4.25 4.25 0 0 0 7 18z',
    cloudUp: 'M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 9.6 4.25 4.25 0 0 0 7 18zM12 15.5v-5M9.75 12.5l2.25-2.25 2.25 2.25',
    cloudDown: 'M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 9.6 4.25 4.25 0 0 0 7 18zM12 10.25v5M9.75 13.25l2.25 2.25 2.25-2.25'
  };

  export type IconName = keyof typeof paths;
</script>

<script lang="ts">
  let { name, size = 22, stroke = 'currentColor', width = 1.7 }:
    { name: IconName; size?: number; stroke?: string; width?: number } = $props();
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" {stroke} stroke-width={width}
  stroke-linecap="round" stroke-linejoin="round">
  <path d={paths[name]} />
</svg>
