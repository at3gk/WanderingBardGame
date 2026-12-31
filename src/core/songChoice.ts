import { FESTIVAL_LEGS } from './journey';
import { biomeAt, type DailyRoad } from './road';
import { Song } from './song';
import { BOOK_TWO_SONGS, SONGS, SONGS_BY_BIOME, songForBiome } from './songs';
import { isCustomSongId, loadCustomSongs } from './customSongs';

/**
 * Choosing one song to learn, instead of letting the songbook rotate.
 *
 * Rotation is the right default — a long walk shouldn't be one tune on
 * repeat — but it is the wrong thing for *learning a piece*. A child who
 * wants to play Twinkle should be able to play Twinkle, and repetition is
 * the whole mechanism by which the letters fade off its notes.
 *
 * `null` means wander: the original behaviour, the road's tunes in their turn.
 * A pinned tune plays wherever the road goes — the road keeps its own
 * geography (it once settled in the tune's home biome; the 3D road of v0.6
 * dropped that, and run 324 cut the leftover `homeBiomeOf`).
 */
export type SongChoice = string | null;

/**
 * What the first three legs play, whatever land they cross (M152, run 578): the two tunes on the way to
 * the busk, the first of which is played there, and then one for each stretch after it.
 *
 * The three sets are the curriculum: low, middle and upper staff. The land would show eleven
 * of the twelve places from middle C to high G in a first five minutes. So the first leg
 * stays low (seven places), the second goes on to the middle, the third to the top. The first
 * ends on the tune heard once, not on *Mary* again (M159, run 584).
 */
const FIRST_LEGS: readonly (readonly string[])[] = [
  ['mary', 'buns', 'oldman', 'buns', 'row', 'oldman'],
  ['oldman', 'row', 'frere', 'mulberry', 'twinkle', 'london'],
  ['frere', 'twinkle', 'spider', 'ode', 'jingle', 'macdonald'],
];

/** The stretches of a leg before a stop: to the busk, and four more. */
const STRETCHES = 5;

const LANDS = Object.keys(SONGS_BY_BIOME);

/**
 * The tune from the second book that a leg sets out with, once the way to the first
 * festival is walked, or null (M154, run 580). It is played as far as the busk and then there.
 *
 * All twelve tunes of the first book are known by then, so nothing on the road was
 * new again, while these seven waited behind a button. One a leg, in the book's order, and
 * then round again; the rest of the leg is the first book's, as before.
 */
export function bookTwoTune(campfires: number, stopsPassed: number): Song | null {
  if (!(campfires >= FESTIVAL_LEGS) || stopsPassed > 0) return null;
  return BOOK_TWO_SONGS[Math.floor(campfires - FESTIVAL_LEGS) % BOOK_TWO_SONGS.length];
}

/**
 * The first book's tunes for a leg, in the order they are played: the one it sets out with, the
 * second on the way to the busk, and one for each stretch after it.
 *
 * From the fourth leg the twelve take turns by halves, two of each land's four: this leg's
 * six are never the last leg's, and all come round on the next but one (M174, run 596). A rotation
 * that moved on by one a leg brought back three of last night's six, and some tune was on
 * five legs running. Two or three days is a good time to have been away from a tune; a day is none.
 *
 * The land underfoot still picks first, from its own two. When those are gone it takes from a
 * land today's road never comes to, so every leg meets the low, the middle and the upper staff.
 *
 * Read from the walk, never counted while the game is open: a counter began again at every
 * launch, and opened a third of the evenings on last night's tune (run 437).
 */
function tunesOfLeg(road: DailyRoad, campfires: number): Song[] {
  const fires = Math.max(0, Math.floor(campfires));
  const first = FIRST_LEGS[fires];
  if (first) return first.map((id) => SONGS.find((song) => song.id === id)!);
  // Which of the two sets out changes too, or the same land would open two legs alike.
  const turn = Math.floor(fires / 2) % 2;
  const left = new Map(LANDS.map((land) => {
    const pair = [SONGS_BY_BIOME[land][fires % 2], SONGS_BY_BIOME[land][(fires % 2) + 2]];
    return [land, turn ? pair.reverse() : pair];
  }));
  const from = [0, ...road.stops.map((stop) => stop.s)].slice(0, STRETCHES);
  const lands = from.map((s) => biomeAt(road, s));
  const unvisited = LANDS.filter((land) => !lands.includes(land));
  // The way to the busk has two. Behind a tune of the second book they are not heard, and stay for later.
  const book = bookTwoTune(fires, 0);
  return [...(book ? [] : [lands[0], lands[0]]), ...lands.slice(1)].map((land) =>
    left.get([land, ...unvisited, ...LANDS].find((at) => left.get(at)?.length)!)!.shift()!);
}

/** The tune for a stretch of today's road, by the stops passed: the chosen one, or the next in its turn. */
export function songOnRoad(choice: SongChoice, road: DailyRoad, campfires: number, stopsPassed: number): Song {
  const chosen = choice ? songForPass(choice, '', 0) : null;
  // An id that is no longer a tune is no choice.
  if (chosen && chosen.id === choice) return chosen;
  const second = bookTwoTune(campfires, stopsPassed);
  if (second) return second;
  const tunes = tunesOfLeg(road, campfires);
  // The second tune on the way has no stretch of its own; with the second book there is none.
  const at = stopsPassed > 0 ? stopsPassed + (bookTwoTune(campfires, 0) ? -1 : 1) : 0;
  return tunes[Math.min(at, tunes.length - 1)];
}

/**
 * The tune the first stretch of a leg goes over to on its way to the busk, or null when it
 * stays with one: a chosen tune is there to be repeated (M113, run 543).
 *
 * The busk still plays the tune he set out with, so it is one they have warmed up on.
 * One from the second book is kept to for the same reason: it is new, and in another key.
 */
export function tuneOnTheWay(playing: Song, choice: SongChoice, road: DailyRoad, campfires: number, stopsPassed: number): Song | null {
  if (stopsPassed > 0 || playing.id === choice || bookTwoTune(campfires, stopsPassed)) return null;
  return tunesOfLeg(road, campfires)[1];
}

/** The chosen song, or the rotation's pick when wandering. Falls back to rotation for an unknown id. */
export function songForPass(choice: SongChoice, biomeId: string, pass: number): Song {
  if (choice) {
    // Both books resolve: a pinned Book Two song is the walk's tune like any
    // other (task 165). The rotation itself stays Book One, the road's own
    // scenery-matched curriculum; `bookTwoTune` is how the other gets onto the road.
    const chosen = SONGS.find((s) => s.id === choice) ?? BOOK_TWO_SONGS.find((s) => s.id === choice);
    if (chosen) return chosen;
    // A family's own tune (task 176) resolves the same way — a saved song
    // is the walk's tune like any other, no home biome required.
    if (isCustomSongId(choice)) {
      const custom = loadCustomSongs().find((s) => s.id === choice);
      if (custom) return custom;
    }
  }
  return songForBiome(biomeId, pass);
}
