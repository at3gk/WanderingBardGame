import { LINES_REMEMBERED } from './fireLine';
import { bookmarkKey } from './profiles';
import { beginSession, createScaffold, decayForDaysAway, ScaffoldState, SESSION_GAIN_CAP } from './scaffold';

/**
 * The only thing this game persists. ~200 bytes: how familiar each staff
 * position has become, so the letter-fading in `scaffold.ts` can span
 * sessions — without it the per-session cap would keep every position
 * near full support forever and the model would be decorative.
 *
 * No login, no menu, no identifiers, no network. Every access is wrapped:
 * `localStorage` can throw on mere property access in private browsing and
 * in sandboxed iframes, and this ships inside GitHub Pages. When it throws
 * the game plays identically and simply starts each session fresh.
 */

const KEY = 'wb.learn.v1';
const SAVE_THROTTLE_MS = 5000;
/**
 * Opened again sooner than this, it is still the same sitting. A phone closes a
 * game it is not showing, and until run 447 every reopening gave each place its
 * whole day's fading again.
 */
const SAME_SITTING_MS = 4 * 3_600_000;

interface Stored {
  v: 1;
  t: number;
  /** Strength, peak, band, and times found by name once there have been any (run 437). */
  p: Record<string, [number, number, number, number?]>;
  /** What each place has gained this sitting, and what it may gain (run 447). Absent when nothing has. */
  g?: Record<string, [number, number]>;
  /** Chosen song id, or absent when wandering. See core/songChoice.ts. */
  s?: string;
  /**
   * Passes walked with each song pinned — the diary fact the by-heart
   * ladder reads (core/mastery.ts). In the same record as the scaffold
   * for the same reason the song choice is: one small anonymous key.
   * Absent in older saves, which reads as never-carried — the safe
   * answer, since it can only mean more help, never less.
   */
  w?: Record<string, number>;
  /**
   * Note-label style (ROADMAP task 191 piece 2a): 'solfege' or absent for
   * the default (letters). Lives here, not a second key — the exact
   * concern `scaffoldStorage`'s own module comment raises about a
   * settings key is "two things to keep in sync," which one more field
   * in this record doesn't create. Set from free play's own toggle (see
   * `setLabelStyle`'s own comment).
   */
  l?: 'solfege';
  /** The lines the last twelve fires asked for, so tonight's is another (run 487). */
  f?: string[];
  /**
   * Places a fire has asked for by name: 1 to be asked again, 0 when that was enough (run 645),
   * 2 when it has been asked again and was not enough then either (run 648).
   */
  a?: Record<string, 0 | 1 | 2>;
}

/**
 * The chosen song rides in the *same* record as the scaffold rather than a
 * second key. That is deliberate: the design's promise is one small
 * anonymous key, and a settings key alongside it would quietly become two
 * things to keep in sync and two things to explain. It is held here in
 * module scope so `saveScaffold` can write it back without every caller
 * having to know about it.
 */
let songChoice: string | null = null;

/** Held beside `songChoice` for the same module-scope reason it is. */
let songWalks: Record<string, number> = {};

/** Held beside `songChoice` for the same module-scope reason it is. */
let labelStyle: 'letter' | 'solfege' = 'letter';

/**
 * The saved note-label style. Defaults to 'letter' — an unset field, an
 * unreadable record, and "no storage at all" all read the same way, which
 * is deliberate: a family that never sees a toggle keeps today's behaviour
 * exactly.
 */
export function currentLabelStyle(): 'letter' | 'solfege' {
  return labelStyle;
}

/**
 * Sets and persists the label style. Called from `freePlayScreen.ts`'s
 * label-style toggle (ROADMAP task 191 piece 2b, run 171) — free play is
 * the "position → sound → name" teaching screen, so that is where a family
 * finds this. `SongNotes.ts`'s walk staff reads it too (task 191 piece 3,
 * run 172): its glyph atlas repaints its 28 note cells in place on a style
 * change, so a toggle mid-walk relabels every note already on the ribbon.
 */
export function setLabelStyle(style: 'letter' | 'solfege', state: ScaffoldState): void {
  labelStyle = style;
  saveScaffold(state, true);
}

/** Every carried song's walk count — the festival's set list is drawn from this. */
export function allSongWalks(): Readonly<Record<string, number>> {
  return { ...songWalks };
}

/** How many walking passes this song has been carried through, lifetime. */
export function songWalksFor(songId: string): number {
  const n = songWalks[songId];
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * One completed pass with `songId` pinned. Writes through on the ordinary
 * throttle — a lost pass or two at a closed tab only ever means a little
 * more help next time, which is the direction this model is allowed to
 * err in.
 */
export function recordSongWalk(songId: string, state: ScaffoldState): void {
  if (typeof songId !== 'string' || songId === '') return;
  songWalks[songId] = Math.min(9999, songWalksFor(songId) + 1);
  saveScaffold(state);
}

function storage(): Storage | null {
  try {
    const s = globalThis.localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

/** Loads the record and applies time-away decay. Always returns a usable state. */
export function loadScaffold(nowMs: number = Date.now()): ScaffoldState {
  const state = createScaffold();
  // A fresh load must not inherit another record's walks — the early
  // returns below (no storage, no record) all mean "never carried".
  songWalks = {};
  labelStyle = 'letter';
  const store = storage();
  if (!store) return state;

  try {
    const raw = store.getItem(bookmarkKey(KEY));
    if (!raw) return state;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed || parsed.v !== 1 || typeof parsed.p !== 'object') return state;

    for (const [step, tuple] of Object.entries(parsed.p)) {
      if (!Array.isArray(tuple)) continue;
      const [strength, peak, band, found] = tuple;
      if (!Number.isFinite(strength) || !Number.isFinite(peak) || !Number.isFinite(band)) continue;
      state.positions[Number(step)] = { strength, peak, band, gained: 0, cap: 0 };
      if (Number.isFinite(found) && Number(found) > 0) state.positions[Number(step)].found = Math.floor(Number(found));
    }

    if (Array.isArray(parsed.f)) state.lines = parsed.f.filter((line) => typeof line === 'string').slice(-LINES_REMEMBERED);

    for (const [step, owed] of Object.entries(parsed.a ?? {})) {
      const place = state.positions[Number(step)];
      if (!place) continue;
      place.owed = owed === 1;
      place.missed = owed !== 0;
    }

    songChoice = typeof parsed.s === 'string' ? parsed.s : null;

    songWalks = {};
    if (parsed.w && typeof parsed.w === 'object' && !Array.isArray(parsed.w)) {
      for (const [id, n] of Object.entries(parsed.w)) {
        if (typeof n === 'number' && Number.isFinite(n) && n > 0) {
          songWalks[id] = Math.min(9999, Math.floor(n));
        }
      }
    }

    labelStyle = parsed.l === 'solfege' ? 'solfege' : 'letter';

    const awayMs = Math.max(0, nowMs - (parsed.t ?? nowMs));
    decayForDaysAway(state, Math.floor(awayMs / 86_400_000));
    beginSession(state);
    if (awayMs < SAME_SITTING_MS) {
      for (const [step, sitting] of Object.entries(parsed.g ?? {})) {
        const place = state.positions[Number(step)];
        if (!place || !Array.isArray(sitting)) continue;
        const [gained, cap] = sitting;
        if (!(gained >= 0) || !(cap >= gained) || cap > SESSION_GAIN_CAP) continue;
        place.gained = gained;
        place.cap = cap;
      }
    }
  } catch {
    return createScaffold();
  }
  return state;
}

let lastSaveMs = 0;

/** Writes the record, throttled. `force` is for page-hide, where the next chance may not come. */
export function saveScaffold(state: ScaffoldState, force = false, nowMs: number = Date.now()): void {
  if (!force && nowMs - lastSaveMs < SAVE_THROTTLE_MS) return;
  const store = storage();
  if (!store) return;
  lastSaveMs = nowMs;
  try {
    const p: Stored['p'] = {};
    const g: NonNullable<Stored['g']> = {};
    const a: NonNullable<Stored['a']> = {};
    for (const [step, s] of Object.entries(state.positions)) {
      p[step] = [Math.round(s.strength * 10) / 10, Math.round(s.peak * 10) / 10, s.band];
      if (s.found) p[step].push(s.found);
      if (s.owed !== undefined) a[step] = s.owed ? 1 : s.missed ? 2 : 0;
      if (s.gained > 0) g[step] = [s.gained, s.cap];
    }
    const record: Stored = { v: 1, t: nowMs, p };
    if (Object.keys(g).length > 0) record.g = g;
    if (songChoice) record.s = songChoice;
    if (Object.keys(songWalks).length > 0) record.w = songWalks;
    if (state.lines?.length) record.f = state.lines;
    if (Object.keys(a).length > 0) record.a = a;
    if (labelStyle === 'solfege') record.l = 'solfege';
    store.setItem(bookmarkKey(KEY), JSON.stringify(record));
  } catch {
    // Quota, private browsing, partitioned storage — the game is unaffected.
  }
}
