/**
 * When tonight's page opens (task 291).
 *
 * The camp line ("Camp, and twelve coins in the case. …") and tonight's page
 * used to go up in the same frame, so on a phone two blocks of text arrived
 * at once over the fire (run 372). The page now waits until the journal is
 * quiet — the camp line read, and any line waiting behind it (the
 * welcome-back line on a resumed visit) read too — and then opens on its
 * own. A tap at the fire opens it at once, as before; the stage owns that.
 *
 * Never a wait the player is made to sit through: the cap means a journal
 * that keeps talking cannot keep the page away, and nothing here blocks a
 * tap. Pure, so it can be tested headless.
 */

/** The longest the page waits behind the journal, in seconds. */
export const CAMP_PAGE_CAP_SEC = 30;

/**
 * Is it time to open tonight's page? `waitedSec` is how long it has been
 * waiting since the camp was made; `journalHoldLeft` is the seconds the
 * journal's current line has left (0 when the card is down); `lineWaiting`
 * is whether a line is queued behind it.
 */
export function campPageDue(
  waitedSec: number,
  journalHoldLeft: number,
  lineWaiting: boolean,
): boolean {
  if (Number.isFinite(waitedSec) && waitedSec >= CAMP_PAGE_CAP_SEC) return true;
  const quiet = !(Number.isFinite(journalHoldLeft) && journalHoldLeft > 0);
  return quiet && !lineWaiting;
}
