import { startOfDay } from './time.ts';

export type Tab = 'home' | 'mom' | 'day' | 'insights';
export type InsightCard = 'stretch' | 'wakings' | 'bedtime' | 'feeds' | 'nights';

// `back` is the overlay to return to on close, e.g. the sleep drawer after a feed during a night waking.
export type Overlay = (
  | { kind: 'sleep' }
  | { kind: 'wakeWindow' }
  | { kind: 'feed' }
  | { kind: 'solids' }
  | { kind: 'note' }
  | { kind: 'medicine' }
  | { kind: 'pump' }
  | { kind: 'diaper' }
  | { kind: 'woke'; guid: string }
  | { kind: 'edit'; guid: string }
  | { kind: 'insight'; card: InsightCard }
  | { kind: 'growth' }
  | { kind: 'settings' }
  | { kind: 'signin' }
) & { back?: Overlay };

export const nav = $state<{ tab: Tab; overlay: Overlay | null; day: number }>({
  tab: 'home',
  overlay: null,
  day: startOfDay(Date.now())
});

/** Switches tabs. The Day tab always opens on today. */
export function showTab(tab: Tab) {
  if (tab === 'day' && nav.tab !== 'day') nav.day = startOfDay(Date.now());
  nav.tab = tab;
  scrollTo(0, 0);
}

// Overlays sit on one history entry, so the Android back gesture closes them.
export function open(overlay: Overlay) {
  if (overlay.kind === 'note' || overlay.kind === 'medicine') holdKeyboard();
  if (nav.overlay) history.replaceState({ overlay: true }, '');
  else history.pushState({ overlay: true }, '');
  nav.overlay = overlay;
}

/**
 * iOS raises the keyboard only for a field focused during a tap, and the note's field isn't there until the sheet
 * mounts. So a stand-in takes focus now and hands the keyboard to the note when it focuses.
 */
function holdKeyboard() {
  const standIn = document.createElement('input');
  standIn.setAttribute('aria-hidden', 'true');
  standIn.tabIndex = -1;
  standIn.className = 'keyboard-stand-in';
  document.body.append(standIn);
  standIn.focus();
  standIn.addEventListener('blur', () => standIn.remove());
}

export function close() {
  if (nav.overlay?.back) nav.overlay = nav.overlay.back;
  else closeAll();
}

/** Closes the overlay without returning to the one it came from. */
export function closeAll() {
  if (history.state?.overlay) history.back();
  else nav.overlay = null;
}

export function listenForBack() {
  addEventListener('popstate', () => {
    const back = nav.overlay?.back;
    if (back) open(back);
    else nav.overlay = null;
  });
}
