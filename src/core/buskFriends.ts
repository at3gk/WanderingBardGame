/**
 * Who he has met comes to hear him play (ROADMAP M180, run 600).
 *
 * The same four people came to every busk there ever was, and the busk is the
 * largest moment of a walk: by the fifth day it was yesterday's picture. Now
 * somebody met on an earlier road is there, most often the one met last, and is
 * the one who waves him over. The four still come; one or two give up their place.
 *
 * Read from the walk, so nothing new is kept. Never said to be owed or missed:
 * whoever comes is a gift, and nobody is ever said to have stayed away.
 *
 * Pure: no DOM, no Three.js.
 */
import { NOT_IN_A_CROWD } from './festival';
import { MEETING_CAST, type CastPart } from './meetingCast';

/** What each is called when a busk ends. Two words after "The" at most: the line has eight. */
export const FRIEND_NAMES: Readonly<Partial<Record<CastPart, string>>> = {
  lamplighter: 'The lamplighter',
  baker: 'The baker',
  bigChild: 'The big sister',
  smallChild: 'The little one',
  burner: 'The charcoal burner',
  fiddler: 'The old fiddler',
  bargeman: 'The bargeman',
  pilgrim: 'The pilgrim',
  pilgrimWoman: 'The pilgrim',
  oldPilgrim: 'The old pilgrim',
  post: 'The night post',
};

/** He sits, so he is there before the bard or not at all. */
const SEATED: readonly CastPart[] = ['fiddler'];

/** A leg has about two meetings: anybody this far back in the list was met on the last one. */
const LAST_LEG = 2;

export interface BuskFriends {
  /** Already there, waving him over, where the old woman would sit. */
  first: CastPart | null;
  /** Comes over while he plays. */
  second: CastPart | null;
}

/**
 * Who comes, from `met` (encounter ids, the latest last). Every third fire the first
 * place is left to the old woman of the busks, or she would never be seen again.
 */
export function buskFriends(met: readonly string[], campfires: number): BuskFriends {
  const fires = Number.isFinite(campfires) ? Math.max(0, Math.floor(campfires)) : 0;
  // Worked out as it was a leg ago, without the people met since: whoever came then has the last claim now.
  const last = whoComes(met.slice(0, -LAST_LEG), fires - 1, []);
  return whoComes(met, fires, [last.first, last.second]);
}

function whoComes(met: readonly string[], fires: number, cameLast: readonly (CastPart | null)[]): BuskFriends {
  if (fires < 1) return { first: null, second: null };
  const people = met.flatMap((id, at) => {
    const cast = Object.prototype.hasOwnProperty.call(MEETING_CAST, id) ? MEETING_CAST[id] : [];
    const parts = cast.map(({ part }) => part).filter((part) => !NOT_IN_A_CROWD.includes(part));
    // Of three pilgrims another one each time.
    return parts.length > 0 ? [{ part: parts[fires % parts.length], lately: at >= met.length - LAST_LEG }] : [];
  });
  const late = people.filter(({ lately }) => lately).map(({ part }) => part).reverse();
  const older = people.filter(({ lately }) => !lately).map(({ part }) => part);
  const turned = older.map((_, i) => older[(i + fires) % older.length]);
  const both = [...late, ...turned];
  const order = [...both.filter((part) => !cameLast.includes(part)), ...both.filter((part) => cameLast.includes(part))];
  const first = fires % 3 === 0 ? null : (order[0] ?? null);
  // Better one friend than the same two again, but not nobody.
  const second = order.find((part) => part !== first && !SEATED.includes(part) && !(first && cameLast.includes(part))) ?? null;
  return { first, second };
}

/** `count` of the crowd, his friends among them. Each takes the place of whoever is most like them; whoever sits was here first. */
export function joinCrowd<P extends { readonly kind: string }>(crowd: readonly P[], first: P | null, second: P | null, count: number): P[] {
  const sits = ({ kind }: P): number => (kind === 'elder' ? 0 : 1);
  const rest = crowd
    .filter(({ kind }) => !(first && kind === 'elder') && kind !== second?.kind)
    .slice(0, count - Number(!!first) - Number(!!second))
    .sort((a, b) => sits(a) - sits(b));
  const joined = [...(first ? [first] : []), ...rest];
  if (second) joined.splice(1, 0, second);
  return joined;
}
