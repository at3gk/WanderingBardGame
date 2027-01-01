/**
 * The grey dog's walk (ROADMAP M89, run 519): "walks you to the end of his
 * street", which for most of the game's life was a dog out of the picture a
 * second after the walk went on.
 *
 * He goes a little ahead and to the left, because on a phone held upright that
 * is the one piece of road with nothing on it: the bard fills the middle and the
 * staff the third below. At the end he runs on, sits down by the lane and lets
 * the bard go past him. So it is the bard who leaves, and no further is his rule.
 *
 * Places are metres along the road from the bard, and to his right.
 * Pure: no DOM, no audio, no Three.js.
 */

/** Where he trots. Tail clear of the staff at 360 px wide, nose clear of the left edge. */
export const BESIDE = { right: -0.8, forward: 3.2 } as const;
/** Where he sits down: far enough on to be seen sitting before the bard is level with him. */
export const STREET_END = { right: -0.95, forward: 9.5 } as const;
/** The length of his street: the tune's coming back, and a line of it. */
export const ESCORT_M = 40;
/** The next stop has its own company. He is sitting well before it. */
export const ESCORT_CLEAR_M = 26;
/**
 * He meets the bard on the right and walks on his left, and the shot takes over
 * two seconds to come round from the one to the other. Until CROSS_AFTER_SEC he
 * only draws ahead, on the side he was met on: crossing at once he was off the
 * left edge of an upright phone for a second and a half (M215, run 629).
 */
export const CROSS_AFTER_SEC = 1.1;
/** How fast he makes up ground on a walking bard. */
const CATCH_UP_MPS = 2.4;
/** Every so often he looks round to see that the bard is coming. */
const LOOK_EVERY_SEC = 5;
const LOOK_SEC = 1.3;

/**
 * How far his nose is turned toward the bard as he trots. Dogs do go a little
 * crabwise, and from straight behind he was a grey stick in a grey rut.
 */
export const CRAB = 0.42;

export interface Escort {
  stage: 'beside' | 'ahead' | 'sat';
  right: number;
  forward: number;
  /** Metres the bard has come since they set out. */
  walked: number;
  sec: number;
}

export function beginEscort(right: number, forward: number): Escort {
  return { stage: 'beside', right, forward, walked: 0, sec: 0 };
}

/**
 * One frame on. `moved` is how far the bard came and `toStop` how far off his
 * next stop is. Once sat he stays where he is, and the bard comes up to him.
 */
export function stepEscort(e: Escort, dt: number, moved: number, toStop: number): void {
  e.sec += dt;
  e.walked += moved;
  if (e.stage === 'sat') {
    e.forward -= moved;
    return;
  }
  if (e.stage === 'beside' && (e.walked >= ESCORT_M || toStop < ESCORT_CLEAR_M)) e.stage = 'ahead';
  const to = e.stage === 'beside' ? BESIDE : STREET_END;
  const dr = e.sec < CROSS_AFTER_SEC ? 0 : to.right - e.right;
  const df = to.forward - e.forward;
  const off = Math.hypot(dr, df);
  // Into step gently; to his own place at a run.
  const speed = e.stage === 'beside' ? Math.min(CATCH_UP_MPS, off * 2.5) : CATCH_UP_MPS;
  const step = Math.min(off, speed * dt);
  if (off > 0) {
    e.right += (dr / off) * step;
    e.forward += (df / off) * step;
  }
  if (e.stage === 'ahead' && off - step < 0.05) e.stage = 'sat';
}

/** Whether he is looking round. All the time while the bard stands; now and then on the way; never at a run. */
export function looksBack(e: Escort, standing: boolean): boolean {
  if (e.stage !== 'beside') return false;
  return standing || e.sec % LOOK_EVERY_SEC > LOOK_EVERY_SEC - LOOK_SEC;
}
