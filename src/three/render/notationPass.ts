/**
 * The notation is drawn after the temporal passes, never through them.
 *
 * Temporal anti-aliasing blends each picture with the ones before it and
 * motion blur smears whatever moves; the notes are the one thing in this game
 * that moves and must be read. So the paper, the glyphs and the hit sparks
 * live on their own layer and are drawn at full resolution over the finished
 * picture. Nothing in the world can cover them, so they test no depth.
 */
export const NOTATION_LAYER = 1;
