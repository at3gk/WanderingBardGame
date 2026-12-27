/**
 * What stands over the fire on some nights (M75, run 509).
 *
 * The ringed moon and the green light were drawn for meetings on the road, at
 * hours no meeting is ever held: 0 times in 1500 days. The fire is the one place
 * in the game that is always dark, and where a player sits still and looks. So
 * they are the fire's now.
 *
 * Counted by fires, never by the calendar or by chance: nobody misses one by
 * staying away, and nothing hints at the next. They fall where no instrument is
 * found (`fire` in `instruments.ts`), so a night brings one new thing or the
 * other. Pure, and read from the journey as it stands, so the save carries nothing.
 */

export type FireSky = 'moon' | 'green';

/** What tonight's page says of it, beside its picture. */
export const FIRE_SKY_LINES: Readonly<Record<FireSky, string>> = {
  moon: 'A ring stands around the moon. Look up.',
  green: 'A green light stands in the north, moving like slow water.',
};

/**
 * Tonight's sky: fires 3, 5, 8 and 11 on the way to the festival (13), and every
 * third one after. Only at the fire of the day's first road: a road walked by
 * moonlight ends at dawn (`dayFractionAt`), and there is no dark to draw on.
 */
export function fireSky(state: { campfires: number; legIndex: number }): FireSky | null {
  const { campfires: fire, legIndex } = state;
  if (legIndex !== 0) return null;
  if (fire === 3) return 'moon';
  if (fire < 5 || fire % 3 !== 2) return null;
  return fire % 2 === 0 ? 'moon' : 'green';
}
