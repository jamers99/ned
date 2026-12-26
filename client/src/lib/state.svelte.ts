import { liveQuery } from 'dexie';
import { reportProblem } from './diagnostics.svelte.ts';

/** One shared clock for every running timer. Timers render from start times, never by accumulating. */
export const clock = $state({ now: Date.now() });

export const status = $state({
  /** The signed-in parent, used as LoggedBy. Empty before the first sign-in. */
  user: '',
  /** Chose to use the app without an account: everything stays on this phone and nothing syncs. */
  guest: false,
  /** Just started a new log: the welcome asks about the baby before Home opens. */
  welcome: false,
  /** The family's Guid: it is also the Guid of its Settings row, and seeds its foods' Guids. */
  family: '',
  /** What the other parent enters when they create their account. Empty until this phone has signed in. */
  inviteCode: '',
  /** True when the refresh token stopped working. The app keeps working; it just can't sync. */
  needsSignIn: false,
  syncing: false,
  /** Which way a sync is moving data right now: 'up' while pushing changes, 'down' while pulling them. */
  direction: '' as '' | 'up' | 'down',
  lastSyncedAt: 0,
  error: ''
});

/** The last time someone said a long nap is still going, so Home and the sleep drawer stop asking for a while. */
export const stillAsleep = $state({ guid: '', at: 0 });

// Live queries only run while this copy of the app is on screen; coming back to the front starts them over.
let onScreen = $state(true);

export function startClock() {
  const update = () => {
    clock.now = Date.now();
    onScreen = document.visibilityState === 'visible';
  };
  update();
  setInterval(update, 1000);
  document.addEventListener('visibilitychange', update);
}

/**
 * Keeps a value in sync with a Dexie query. `deps` reads the reactive values the query depends on,
 * so the query re-runs when they change. Call it while a component initializes.
 */
export function live<T, D = undefined>(query: (deps: D) => Promise<T>, initial: T, deps?: () => D) {
  let value = $state.raw(initial);
  $effect(() => {
    // A hidden copy (a background browser tab, say) that Android freezes mid-read holds up every save in the
    // copy on screen, and every read after it. So hidden copies don't read; they keep their last value.
    if (!onScreen) return;
    const current = deps?.() as D;
    const subscription = liveQuery(() => query(current)).subscribe({
      next: result => (value = result),
      error: reportProblem
    });
    return () => subscription.unsubscribe();
  });
  return {
    get value() {
      return value;
    }
  };
}
