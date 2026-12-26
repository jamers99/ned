import type { BabyEvent } from './db.ts';
import { addDays, startOfDay } from './time.ts';

// Mom's water. Each entry keeps the ounces it was logged with, so a new bottle size never changes past days.

/** What one tap adds until Mom sets her own bottle's size. */
export const defaultWaterOz = 16;
export const maxWaterOz = 200;

const tenths = (n: number) => Math.round(n * 10) / 10;

export const waterIn = (events: BabyEvent[], from: number, to = Infinity) =>
  events.filter(e => e.Type === 'Water' && !e.Deleted && e.Start >= from && e.Start < to);

export const ounces = (water: BabyEvent[]) => tenths(water.reduce((sum, e) => sum + (e.WaterOz ?? 0), 0));

/** Ounces on each of the last seven days, today last. */
export function waterByDay(events: BabyEvent[], now: number): { label: string; oz: number }[] {
  return [-6, -5, -4, -3, -2, -1, 0].map(k => {
    const from = addDays(startOfDay(now), k);
    return {
      label: new Date(from).toLocaleDateString([], { weekday: 'short' }),
      oz: ounces(waterIn(events, from, addDays(from, 1)))
    };
  });
}

/**
 * Ounces a day over the last seven whole days, and over the seven before. Days with none logged are left out:
 * they are more likely unlogged than dry. Each needs two days.
 */
export function waterStats(events: BabyEvent[], now: number): { perDay: number; before: number | null } | null {
  const today = startOfDay(now);
  const perDay = (from: number, to: number) => {
    const water = waterIn(events, from, to);
    const days = new Set(water.map(e => startOfDay(e.Start))).size;
    return days < 2 ? null : Math.round(ounces(water) / days);
  };
  const latest = perDay(addDays(today, -7), today);
  return latest == null ? null : { perDay: latest, before: perDay(addDays(today, -14), addDays(today, -7)) };
}
