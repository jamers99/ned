import { describe, expect, it } from 'vitest';
import { newEvent } from './actions.ts';
import { dayTimeline } from './sleep.ts';
import { ounces, waterByDay, waterIn, waterStats } from './water.ts';

const at = (dayOfMonth: number, time: string) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(2026, 9, dayOfMonth, h, m).getTime();
};
const drink = (dayOfMonth: number, time: string, oz = 16.9) =>
  newEvent({ Type: 'Water', Start: at(dayOfMonth, time), End: at(dayOfMonth, time), BottleOz: oz });
const now = at(18, '13:00');

describe("Mom's water", () => {
  it('adds up each entry at its own size, without rounding errors or deleted ones', () => {
    const water = [drink(18, '8:00'), drink(18, '10:00'), drink(18, '12:00', 24), { ...drink(18, '12:30'), Deleted: true }];
    expect(ounces(waterIn(water, at(18, '0:00')))).toBe(57.8);
  });

  it('charts the last seven days, today last', () => {
    const days = waterByDay([drink(11, '9:00'), drink(12, '9:00', 20), drink(17, '23:59', 30), drink(18, '0:00', 8)], now);
    expect(days.map(d => d.value)).toEqual([20, 0, 0, 0, 0, 30, 8]);
  });

  it('averages whole days that have any, and needs two of them', () => {
    expect(waterStats([drink(17, '9:00'), drink(18, '9:00')], now)).toBeNull();
    expect(waterStats([drink(15, '9:00', 40), drink(17, '9:00', 60), drink(18, '9:00', 8)], now)).toEqual({ perDay: 50, before: null });
    expect(waterStats([drink(5, '9:00', 30), drink(6, '9:00', 40), drink(15, '9:00', 40), drink(17, '9:00', 60)], now))
      .toEqual({ perDay: 50, before: 35 });
  });

  it('stays on its own calendar day in Day, even after bedtime', () => {
    const night = newEvent({ Type: 'Sleep', IsNight: true, Start: at(17, '20:00'), End: at(18, '6:00') });
    const events = [night, drink(17, '22:00', 10), drink(18, '2:00', 12)];
    const shown = (day: number) => JSON.stringify(dayTimeline(events, at(day, '0:00'), now).rows);
    expect(shown(17)).toContain('"BottleOz":10');
    expect(shown(18)).toContain('"BottleOz":12');
    expect(shown(18)).not.toContain('"BottleOz":10');
  });
});
