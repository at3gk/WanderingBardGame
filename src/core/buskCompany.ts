/**
 * Which four people live along this road and stop at its busk (M180, run 600).
 *
 * Until then the same four stood there every day, in the same clothes: played four
 * days running, the busk was the one picture that never changed. There are four
 * companies now, taken in turn by the fires behind the bard, so nobody seen
 * yesterday is there today, and the first road has the four it always had.
 *
 * Every company is one of each kind: the kinds are the outlines, and what the
 * places at a busk and the parts they sing go by. Only who wears them changes.
 *
 * Pure: how they look is `three/actors/buskLooks.ts`.
 */
import type { ListenerKind } from './buskWords';

export const BUSK_COMPANIES = 4;

export function buskCompanyOf(fires: number): number {
  return Number.isFinite(fires) ? Math.max(0, Math.floor(fires)) % BUSK_COMPANIES : 0;
}

/** Whoever has a trade that shows is called by it. Two words at most: the line has eight. */
export const CALLED: readonly Partial<Readonly<Record<ListenerKind, string>>>[] = [
  {},
  { walker: 'The gardener', child: 'The goose-boy' },
  { walker: 'The farmer', child: 'The girl' },
  { walker: 'The angler', child: 'The girl' },
];
