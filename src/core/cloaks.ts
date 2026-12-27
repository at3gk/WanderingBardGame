/**
 * What the coins are for (M74, run 505): a cloak and hat of another colour.
 *
 * Until then a coin bought nothing, and the count went back to nought each
 * morning. A cloak is the biggest thing on the screen while he walks, so a
 * choice made here is seen every minute afterwards. It is only ever a colour:
 * no cloak plays better, none is there for a day only, and none can be bought
 * with money.
 *
 * Pure: colours are numbers here, and `Bard.setCloak` paints them.
 */

export interface Cloak {
  id: string;
  name: string;
  /** Coins, once. 0 is the one he set out in. */
  price: number;
  cloth: number;
  /** Multiplied into the weave, so it stays pale and near the cloth's own hue. */
  weave: number;
  hat: number;
}

/**
 * A leg earns about 90 coins and an open case up to 60, so there is one to
 * choose every day or two and the last comes near the festival. No green: he
 * has to be found at a glance in a green country.
 */
export const CLOAKS: readonly Cloak[] = [
  { id: 'rust', name: 'Rust red', price: 0, cloth: 0xa8452f, weave: 0xd98a5c, hat: 0x8c3d33 },
  { id: 'marigold', name: 'Marigold', price: 120, cloth: 0xf0a238, weave: 0xf7d59a, hat: 0xa8562a },
  { id: 'river', name: 'River blue', price: 200, cloth: 0x3a72ad, weave: 0xa9c8ea, hat: 0x2d5482 },
  { id: 'heather', name: 'Heather', price: 280, cloth: 0x8355a0, weave: 0xd2b4e6, hat: 0x61407c },
  { id: 'rose', name: 'Wild rose', price: 360, cloth: 0xd0668a, weave: 0xf2b8cb, hat: 0x9c4465 },
  { id: 'snow', name: 'First snow', price: 440, cloth: 0xd8d3c8, weave: 0xf2ece0, hat: 0x8f8a94 },
];

export const FIRST_CLOAK = CLOAKS[0]!;

/** An id this build doesn't know is the cloak he set out in. */
export function cloakById(id: string): Cloak {
  return CLOAKS.find((cloak) => cloak.id === id) ?? FIRST_CLOAK;
}

/** What it costs the bard who has `owned`: nothing the second time. */
export function costOf(cloak: Cloak, owned: readonly string[]): number {
  return cloak.price === 0 || owned.includes(cloak.id) ? 0 : cloak.price;
}
