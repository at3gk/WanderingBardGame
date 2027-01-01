/**
 * The last steps of the day: off the lane, round the end of the log, and down
 * onto it with his back to where he came from (M217, run 631).
 *
 * He used to be put on the seat in one frame, standing, and fold up there: a
 * man on a log. On a tall phone that step of five metres also left him out of
 * the picture for the first second and a half of somebody's first fire.
 *
 * Plain arithmetic in the seat's own frame: `ahead` is toward the fire,
 * `across` is to his left as he sits. The lantern stands on his right, further
 * out than `END_M`; the pack is on his left and closer, so he goes round by
 * the right, which is also the side that is not in front of the flame.
 *
 * At the festival he does not sit: he comes in off the lane to `festivalEdge`
 * and stands there, looking up the grounds at the stage (M220, run 634).
 */
import { WALK_SPEED } from '../../core/walk';

/** Where he stands to sit down: in front of the log by as much as his feet are once he is on it. */
export const STAND_AHEAD_M = 0.3;
/** How far to the side he passes the end of the log (it is 0.43 long that way). */
const END_M = -0.85;
/** The last stretch is taken slower, down to this much of a walk. */
const SLOW_M = 1.1;
const SLOWEST = 0.22;
/** Over this last stretch he turns to the fire. */
const TURN_M = 0.35;
const STEPS = 48;

export interface Place {
  x: number;
  z: number;
  heading: number;
}

/** Where he stops at the festival: behind the log and past its end, so short of the lantern, the fire ahead on his left. */
const EDGE_RIGHT_M = 0.75;
const EDGE_SHORT_M = 2.95;

const ease = (t: number) => t * t * (3 - 2 * t);

/** From one heading to another the short way round; `t` is 0 to 1. */
export function turnBetween(from: number, to: number, t: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
}

type Spot = { x: number; z: number };

/** His place at the festival. `fire` and `stage` in one frame; so is the answer. */
export function festivalEdge(fire: Spot, stage: Spot): Place {
  const up = Math.atan2(stage.x - fire.x, stage.z - fire.z);
  const x = fire.x - Math.cos(up) * EDGE_RIGHT_M - Math.sin(up) * EDGE_SHORT_M;
  const z = fire.z + Math.sin(up) * EDGE_RIGHT_M - Math.cos(up) * EDGE_SHORT_M;
  return { x, z, heading: Math.atan2(stage.x - x, stage.z - z) };
}

export class ToTheSeat {
  /** Metres gone. */
  private gone = 0;
  private readonly points: (Spot & { at: number })[] = [];
  readonly lengthM: number;
  private readonly seat: Place;

  /** `standing`: `seat` is where he stops on his feet, with no log to go round. */
  constructor(from: Place, seat: Place, readonly standing = false) {
    this.seat = { ...seat };
    const sin = Math.sin(seat.heading);
    const cos = Math.cos(seat.heading);
    const spot = (across: number, ahead: number) => ({ x: seat.x + cos * across + sin * ahead, z: seat.z - sin * across + cos * ahead });
    const end = standing ? { x: seat.x, z: seat.z } : spot(END_M, 0);
    const stand = spot(0, STAND_AHEAD_M);
    // He leaves the lane the way he was walking, and passes the log's end square to it.
    const far = Math.hypot(end.x - from.x, end.z - from.z);
    const [leave, reach] = [far * 0.12, far * 0.25];
    const bend = (a: Spot, b: Spot, c: Spot, d: Spot) => {
      for (let i = this.points.length ? 1 : 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const u = 1 - t;
        const mix = (k: 'x' | 'z') => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
        const [x, z] = [mix('x'), mix('z')];
        const last = this.points.at(-1);
        this.points.push({ x, z, at: last ? last.at + Math.hypot(x - last.x, z - last.z) : 0 });
      }
    };
    bend(from, { x: from.x + Math.sin(from.heading) * leave, z: from.z + Math.cos(from.heading) * leave }, spot(standing ? 0 : END_M, -reach), end);
    if (!standing) bend(end, spot(END_M, 0.3), spot(-0.5, STAND_AHEAD_M + 0.1), stand);
    this.lengthM = this.points.at(-1)!.at;
  }

  get left(): number {
    return this.lengthM - this.gone;
  }

  get there(): boolean {
    return this.gone >= this.lengthM - 1e-6;
  }

  /** 0 on the lane, 1 in front of the log. */
  get share(): number {
    return this.gone / this.lengthM;
  }

  /** Walks on for `dt` seconds; returns the metres gone in it. */
  walk(dt: number): number {
    const left = this.lengthM - this.gone;
    const pace = SLOWEST + (1 - SLOWEST) * Math.min(1, left / SLOW_M);
    const step = Math.min(left, WALK_SPEED * pace * dt);
    this.gone += step;
    return step;
  }

  /** Where he is, and which way he faces. */
  place(): Place {
    let i = 1;
    while (i < this.points.length - 1 && this.points[i].at < this.gone) i++;
    const [a, b] = [this.points[i - 1], this.points[i]];
    const t = b.at > a.at ? Math.min(1, (this.gone - a.at) / (b.at - a.at)) : 1;
    const left = this.lengthM - this.gone;
    const along = Math.atan2(b.x - a.x, b.z - a.z);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      heading: turnBetween(along, this.seat.heading, ease(Math.max(0, 1 - left / TURN_M))),
    };
  }
}

/** Sitting down and getting up keep the boots where they are: `sat` is 0 on his feet, 1 on the log. */
export function onTheSeat(seat: Place, sat: number): { x: number; z: number } {
  const ahead = STAND_AHEAD_M * (1 - sat);
  return { x: seat.x + Math.sin(seat.heading) * ahead, z: seat.z + Math.cos(seat.heading) * ahead };
}
