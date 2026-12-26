import type { BabyEvent, Settings } from './db.ts';
import { addDays, atMinuteOfDay, day, startBefore, duration, endAfter, hour, minute, minuteOfDay, startOfDay } from './time.ts';

export type SleepTargets = Pick<Settings, 'NapsPerDay' | 'NapWakeWindowMinutes' | 'BedtimeWakeWindowMinutes'
  | 'NightStartMinutes' | 'NightEndMinutes'>;

/** Targets for about seven months old. */
export const defaultTargets: SleepTargets = {
  NapsPerDay: 2,
  NapWakeWindowMinutes: 150,
  BedtimeWakeWindowMinutes: 210,
  NightStartMinutes: 20 * 60,
  NightEndMinutes: 6 * 60
};

/** The settings row, with defaults for anything a phone hasn't pulled yet (such as fields added later). */
export function targetsFrom(row: Partial<SleepTargets> | undefined): SleepTargets {
  return { ...defaultTargets, ...Object.fromEntries(Object.entries(row ?? {}).filter(([, v]) => v != null)) };
}

const windowSlack = 10 * minute;

/**
 * Whether a time is between bedtime and morning. A sleep starting then is a night sleep (decided once when it
 * starts; the Day view's edit sheet can change it), and the app goes dim.
 */
export function isNightTime(ms: number, targets: Pick<SleepTargets, 'NightStartMinutes' | 'NightEndMinutes'>): boolean {
  const m = minuteOfDay(ms);
  const from = targets.NightStartMinutes;
  const to = targets.NightEndMinutes;
  return from <= to ? m >= from && m < to : m >= from || m < to;
}

const isSleep = (e: BabyEvent) => e.Type === 'Sleep' && !e.Deleted;
const isNap = (e: BabyEvent) => isSleep(e) && !e.IsNight;
/** Logged on the Mom tab: about her, not the baby. */
export const isMoms = (e: BabyEvent) => ['Water', 'Pump', 'Medicine'].includes(e.Type);
export const byStart = (a: BabyEvent, b: BabyEvent) => a.Start - b.Start;

export function latestRunning(events: BabyEvent[], type: BabyEvent['Type']): BabyEvent | undefined {
  return events.filter(e => e.Type === type && !e.Deleted && e.End == null).sort(byStart).at(-1);
}

function lastCompletedSleep(events: BabyEvent[]): BabyEvent | undefined {
  return events.filter(e => isSleep(e) && e.End != null).sort((a, b) => a.End! - b.End!).at(-1);
}

export function wakingsDuring(sleep: BabyEvent, events: BabyEvent[]): BabyEvent[] {
  const end = sleep.End ?? Infinity;
  return events
    .filter(e => e.Type === 'NightWaking' && !e.Deleted && e.Start >= sleep.Start && e.Start < end)
    .sort(byStart);
}

/**
 * A running waking's start from a time picked on the wheel: earlier today if the time hasn't come yet, and kept
 * inside its night, so the drawer keeps showing it (and it can be ended).
 */
export function wakingStart(sleep: BabyEvent, picked: number, now: number): number {
  return Math.min(now, Math.max(sleep.Start, startBefore(now, picked)));
}

/** Time asleep: a night's span minus the time she was awake during it. */
export function timeAsleep(sleep: BabyEvent, wakings: BabyEvent[], now: number): number {
  const end = sleep.End ?? now;
  const awake = wakings.reduce((sum, w) => {
    const from = Math.max(w.Start, sleep.Start);
    const to = Math.min(w.End ?? now, end);
    return sum + Math.max(0, to - from);
  }, 0);
  return Math.max(0, end - sleep.Start - awake);
}

/** Which nap of the day a sleep is, counting from the end of the last night. */
export function napNumber(sleep: BabyEvent, events: BabyEvent[]): number {
  const dayStart = lastNightEnd(events, sleep.Start) ?? startOfDay(sleep.Start);
  return events.filter(e => isNap(e) && e.Start >= dayStart && e.Start <= sleep.Start).length;
}

function lastNightEnd(events: BabyEvent[], before: number): number | undefined {
  return events
    .filter(e => isSleep(e) && e.IsNight && e.End != null && e.End <= before)
    .map(e => e.End!)
    .sort((a, b) => a - b)
    .at(-1);
}

export interface NextSleep {
  kind: 'nap' | 'bedtime';
  napNumber: number;
  awakeSince: number;
  targetMinutes: number;
  /** The target window: the wake-window target ± 10 minutes for a nap; the bedtime itself for bed. */
  from: number;
  to: number;
}

/** When the next sleep should start, from the wake-window target for this nap of the day. */
export function nextSleep(events: BabyEvent[], targets: SleepTargets, now: number): NextSleep | null {
  const last = lastCompletedSleep(events);
  if (!last) return null;

  const awakeSince = last.End!;
  const dayStart = lastNightEnd(events, awakeSince + 1) ?? startOfDay(awakeSince);
  const napsToday = events.filter(e => isNap(e) && e.Start >= dayStart && e.Start < awakeSince).length;
  const napTarget = targets.NapWakeWindowMinutes;
  const bedtime = atMinuteOfDay(awakeSince, targets.NightStartMinutes);
  // Another nap only fits if it can start in time to leave the wake window before bed. A nap she skips stops
  // fitting once that time has passed.
  const latestNap = bedtime - targets.BedtimeWakeWindowMinutes * minute;
  const noRoomForNap = Math.max(awakeSince + napTarget * minute, now) > latestNap;
  const isBedtime = napsToday >= targets.NapsPerDay || noRoomForNap;

  if (!isBedtime) {
    const center = awakeSince + napTarget * minute;
    return {
      kind: 'nap', napNumber: napsToday + 1, awakeSince, targetMinutes: napTarget,
      from: center - windowSlack, to: center + windowSlack
    };
  }

  // Bedtime is the bedtime setting, whatever the wake window says; her wake window is however long that leaves.
  return {
    kind: 'bedtime', napNumber: napsToday + 1, awakeSince, targetMinutes: Math.round((bedtime - awakeSince) / minute),
    from: bedtime, to: bedtime
  };
}

/** The middle half of her recent nap lengths, rounded to 5 minutes. Null until there are a few naps. */
export function typicalNapRange(events: BabyEvent[], now: number): [number, number] | null {
  const lengths = events
    .filter(e => isNap(e) && e.End != null && e.Start > now - 14 * day)
    .map(e => e.End! - e.Start)
    .sort((a, b) => a - b);
  if (lengths.length < 4) return null;

  const round = (ms: number) => Math.round(ms / (5 * minute)) * 5 * minute;
  const quartile = (q: number) => lengths[Math.round(q * (lengths.length - 1))];
  return [round(quartile(0.25)), round(quartile(0.75))];
}

/** How long a nap runs before Ned asks if she's still asleep: well past her usual longest, or 3h with no history. */
export function napOverdueAfter(events: BabyEvent[], now: number): number {
  const typical = typicalNapRange(events, now);
  return typical ? typical[1] + Math.max(30 * minute, typical[1] / 2) : 3 * hour;
}

/**
 * Whether to ask if a running nap is still going, because someone may have forgotten Woke up.
 * Saying she is still asleep (at `confirmedAt`) quiets the question for an hour.
 */
export function askStillAsleep(sleep: BabyEvent, events: BabyEvent[], now: number, confirmedAt = 0): boolean {
  if (sleep.IsNight || sleep.End != null) return false;
  return now - sleep.Start > napOverdueAfter(events, now) && now - confirmedAt > hour;
}

/**
 * A waking logged after the fact, from the clock times on two time wheels: it starts at the first such time after
 * the night began and ends at the first after that, no later than now or the night's end. Null if that falls
 * outside the night.
 */
export function pastWaking(sleep: BabyEvent, from: number, to: number, now: number): { Start: number; End: number } | null {
  const limit = Math.min(now, sleep.End ?? now);
  const start = endAfter(sleep.Start, from);
  if (start >= limit) return null;
  const end = Math.min(limit, endAfter(start, to));
  return end > start ? { Start: start, End: end } : null;
}

/**
 * The local day an event shows under on the Day screen. A night, and the wakings in it, belong to the
 * morning it ends, so "Thursday" starts with Wednesday night's sleep.
 */
export function dayOf(e: BabyEvent): number {
  const belongsToMorning = (e.Type === 'Sleep' && e.IsNight) || e.Type === 'NightWaking';
  return startOfDay(belongsToMorning ? e.Start + 12 * hour : e.Start);
}

export type DayRow =
  | { kind: 'sleep'; event: BabyEvent; label: string; asleep: number; wakings: BabyEvent[]; during: BabyEvent[] }
  | { kind: 'window'; label: string }
  | { kind: 'event'; event: BabyEvent };

export interface DayTimeline {
  rows: DayRow[];
  sleepTotal: number;
  napCount: number;
  napTotal: number;
  feedCount: number;
  nursingTotal: number;
  /** Diapers changed, and how many were wet and dirty (one that was both counts as each). */
  diaperCount: number;
  wetCount: number;
  dirtyCount: number;
}

/**
 * Everything that belongs to one day, in order, with awake gaps between sleeps shown as wake windows.
 * Anything logged during a night (a waking, a night feed) belongs to that night's morning, and anything logged
 * during a sleep is grouped in that sleep's row (`during`), so a night reads as one block.
 */
export function dayTimeline(events: BabyEvent[], dayStart: number, now: number): DayTimeline {
  const nights = events.filter(e => isSleep(e) && e.IsNight);
  // What Mom logs for herself keeps its own calendar day, so Day's water matches the Mom tab's.
  const nightAround = (e: BabyEvent) =>
    e.Type === 'Sleep' || isMoms(e) ? undefined : nights.find(n => e.Start >= n.Start && e.Start < (n.End ?? now));
  // Tonight shows on today while it runs, even before midnight, so it's on the page Day opens to. It still
  // counts toward its morning, so it (and what happened in it) stays out of today's totals until then.
  const shownOn = (e: BabyEvent) =>
    e.Type === 'Sleep' && e.IsNight && e.End == null ? Math.min(dayOf(e), startOfDay(now)) : dayOf(e);
  const dayFor = (e: BabyEvent) => shownOn(nightAround(e) ?? e);
  const early = (e: BabyEvent) => {
    const night = e.Type === 'Sleep' ? e : nightAround(e);
    return night != null && shownOn(night) !== dayOf(night);
  };
  const own = events.filter(e => !e.Deleted && dayFor(e) === dayStart).sort(byStart);
  const timeline: DayTimeline = {
    rows: [], sleepTotal: 0, napCount: 0, napTotal: 0, feedCount: 0, nursingTotal: 0, diaperCount: 0, wetCount: 0,
    dirtyCount: 0
  };
  const sleepRows: Extract<DayRow, { kind: 'sleep' }>[] = [];
  // The sleep an event happened in. A night wins if a nap overlaps it.
  const sleepRowAround = (e: BabyEvent) => sleepRows
    .filter(r => e.Start >= r.event.Start && e.Start < (r.event.End ?? now))
    .sort((a, b) => Number(b.event.IsNight) - Number(a.event.IsNight))[0];
  let previousSleepEnd: number | null = null;
  let windowSlot = 0;

  for (const event of own) {
    if (event.Type === 'Sleep') {
      if (previousSleepEnd != null && event.Start > previousSleepEnd) {
        const awake = duration(event.Start - previousSleepEnd);
        const label = event.IsNight ? `Awake ${awake} until bedtime` : `Awake ${awake}`;
        timeline.rows.splice(windowSlot, 0, { kind: 'window', label });
      }

      const wakings = event.IsNight ? wakingsDuring(event, events) : [];
      const asleep = timeAsleep(event, wakings, now);
      if (!early(event)) timeline.sleepTotal += asleep;
      if (!event.IsNight) {
        timeline.napCount++;
        timeline.napTotal += asleep;
      }

      const label = event.IsNight ? 'Night' : `Nap ${timeline.napCount}`;
      const row = { kind: 'sleep' as const, event, label, asleep, wakings, during: [] as BabyEvent[] };
      sleepRows.push(row);
      timeline.rows.push(row);
      previousSleepEnd = event.End;
      windowSlot = timeline.rows.length;
      continue;
    }

    if (event.Type === 'Feed' && !early(event)) {
      timeline.feedCount++;
      timeline.nursingTotal += (event.LeftSeconds + event.RightSeconds) * 1000;
    }
    if (event.Type === 'Diaper' && !early(event)) {
      timeline.diaperCount++;
      if (event.DiaperKind === 'Wet' || event.DiaperKind === 'Both') timeline.wetCount++;
      if (event.DiaperKind === 'Dirty' || event.DiaperKind === 'Both') timeline.dirtyCount++;
    }
    const around = sleepRowAround(event);
    if (around) {
      around.during.push(event);
      continue;
    }
    timeline.rows.push({ kind: 'event', event });
  }

  // Tonight's sleep belongs to tomorrow, but the wake window leading into it belongs to today.
  const bedtime = events.find(e => isSleep(e) && e.IsNight && shownOn(e) === addDays(dayStart, 1));
  if (previousSleepEnd != null && bedtime && bedtime.Start > previousSleepEnd)
    timeline.rows.splice(windowSlot, 0, { kind: 'window', label: `Awake ${duration(bedtime.Start - previousSleepEnd)} until bedtime` });

  return timeline;
}
