/**
 * Which of two layouts a screen gets (run 458): the staff under the bard from
 * edge to edge, or along the foot between the marks in the corners.
 *
 * The staff (`three/fx/SongNotes.ts`) and the marks (`ui/hudLayout.ts`) both
 * ask here, so they cannot disagree about who has the middle of the bottom row.
 * 1.2 keeps a folding phone opened out, which is nearly square, with the
 * upright ones, and puts a tablet on its side (1.33) with the wide ones.
 */
export const WIDE_ASPECT = 1.2;

export function isWideFrame(aspect: number): boolean {
  return aspect > WIDE_ASPECT;
}
