import { db, getMeta, setMeta } from './db.ts';
import { status } from './state.svelte.ts';

// Starting a new log (a new account, or trying Ned without one) opens a short welcome before Now: the baby's
// name and pronouns, their nights, and whether to track diapers. Signing in or joining a partner's log skips it.

export async function loadWelcome() {
  status.welcome = (await getMeta<boolean>('welcome')) ?? false;
}

export async function startWelcome() {
  await setMeta('welcome', true);
  status.welcome = true;
}

export async function finishWelcome() {
  await db.meta.delete('welcome');
  status.welcome = false;
}
