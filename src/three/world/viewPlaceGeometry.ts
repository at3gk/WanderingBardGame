/**
 * The five things a view can look at (`viewPlace.ts`), front toward +Z, feet at
 * y = 0 with a footing below it for sloping ground. Seen from fifty metres, so
 * each is a few big shapes: an outline, a warm or a cool roof, lit windows.
 */
import { BufferGeometry } from 'three';
import { mulberry32, type Rand } from '../../core/rng';
import {
  addSway, box, fromPositions, made, mergeGeometries, paint, taperedCylinder, translateXZ, translateY,
} from './geometry';
import type { SurfaceName } from '../render/surfaces';
import type { ViewPlaceKind } from './viewPlace';

const FOOTING_M = 2.4;
const LIME = 0xefe2c6;
const STONE = 0xbfae94;
const DARK = 0x4a3b34;
const TILE = 0xa83a27;
const SLATE = 0x3f6285;
const FLAG = 0xd98a2b;
const GLASS = 0x46566a;
const LIT = 0xffd08a;
const BRASS = 0xe0a63a;
const MOSS = 0x7f9a4a;
/** Set stones, by the wall they are set in: two darker than it and one paler. */
const SET_IN: Record<number, readonly number[]> = { [LIME]: [0xd2bf9c, 0xc2ab88, 0xfff6e2], [STONE]: [0xa39178, 0xae9874, 0xddd0b6] };
/** What shows round them. */
export const MORTAR: Record<number, number> = { [LIME]: 0xa4937a, [STONE]: 0x827460 };

/** Where the sails turn, in the windmill's own frame. */
export const MILL_HUB = { x: 0, y: 7.1, z: 2.0 };
const SAIL_M = 4.3;
/** The middle of each of the old arches. */
const ARCHES = [-2.7, 0, 2.7];
/** Where the great bell hangs from, in its gate's own frame. */
export const BELL_PIVOT = { x: 0, y: 5.75, z: 0 };

type Pane = readonly [x: number, y: number, z: number, w: number, h: number];

const PANES: Record<ViewPlaceKind, readonly Pane[]> = {
  windmill: [[0, 4.1, 1.66, 0.75, 0.95], [-0.75, 2.1, 1.78, 0.6, 0.8]],
  tower: [[0, 9.0, 1.72, 0.8, 1.15], [0, 5.6, 1.42, 0.55, 0.95], [0.35, 2.9, 1.52, 0.55, 0.95]],
  castle: [[-3.3, 4.5, 1.72, 0.55, 0.95], [3.3, 4.5, 1.72, 0.55, 0.95], [-0.7, 6.6, -0.12, 0.6, 1.0], [0.7, 6.6, -0.12, 0.6, 1.0]],
  belfry: [[-2.45, 3.3, 0.8, 0.5, 0.95], [2.45, 3.3, 0.8, 0.5, 0.95]],
  // A lantern under each arch.
  arches: ARCHES.map((x) => [x, 3.6, 0.22, 0.55, 0.75] as const),
};
const DOORS: Partial<Record<ViewPlaceKind, readonly Pane[]>> = {
  windmill: [[0.55, 0.9, 2.02, 0.95, 1.8]],
  tower: [[-0.2, 1.0, 1.5, 1.0, 2.0]],
  castle: [[0, 1.2, 0.5, 1.6, 2.4]],
};

/** A board whose face looks out along +Z. */
function pane([x, y, z, w, h]: Pane, grow: number, out: number): BufferGeometry {
  const board = box(w + grow, h + grow, 0.36);
  translateY(board, y - (h + grow) / 2);
  translateXZ(board, x, z - 0.18 + out);
  return board;
}

function finish(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  addSway(merged, 0, 1, 0);
  return merged;
}

/** A round roof to a point, its underside shut. */
function spire(radius: number, height: number, baseY: number, sides = 8): BufferGeometry {
  const verts: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const b = ((i + 1) / sides) * Math.PI * 2;
    const p = [Math.cos(a) * radius, baseY, Math.sin(a) * radius];
    const q = [Math.cos(b) * radius, baseY, Math.sin(b) * radius];
    verts.push(...p, 0, baseY + height, 0, ...q);
    verts.push(...p, ...q, 0, baseY, 0);
  }
  return fromPositions(verts);
}

/** A pole and a two-sided pennant streaming to +X. */
function pennant(baseY: number): { pole: BufferGeometry; cloth: BufferGeometry } {
  const pole = box(0.12, 1.7, 0.12);
  translateY(pole, baseY);
  const [y0, y1] = [baseY + 0.85, baseY + 1.65];
  const cloth = fromPositions([
    0, y0, 0.03, 1.5, (y0 + y1) / 2, 0.03, 0, y1, 0.03,
    0, y0, -0.03, 0, y1, -0.03, 1.5, (y0 + y1) / 2, -0.03,
  ]);
  return { pole, cloth };
}

/** A wall with a round-topped way through it: `half` wide each side of `x`, from the spring of the arch to `top`. */
function archWall(x: number, half: number, radius: number, spring: number, top: number, depth: number): BufferGeometry {
  const steps = 8;
  const ends: Array<[number, number]> = [[x - half, spring]];
  for (let i = 0; i <= steps; i++) {
    const angle = Math.PI * (1 - i / steps);
    ends.push([x + Math.cos(angle) * radius, spring + Math.sin(angle) * radius]);
  }
  ends.push([x + half, spring]);
  return slab(ends, ends.map(([at]) => [at, top]), depth);
}

/** The ring of stones about an arch. */
function archRing(x: number, inner: number, outer: number, spring: number, depth: number): BufferGeometry {
  const steps = 8;
  const arc = (radius: number): Array<[number, number]> => Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps);
    return [x + Math.cos(angle) * radius, spring + Math.sin(angle) * radius];
  });
  return slab(arc(inner), arc(outer), depth);
}

/** What lies between a line below and a line above, both from left to right, given a thickness. */
function slab(low: ReadonlyArray<[number, number]>, high: ReadonlyArray<[number, number]>, depth: number): BufferGeometry {
  const verts: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]): void => { verts.push(...a, ...b, ...c, ...a, ...c, ...d); };
  const z = depth / 2;
  const last = low.length - 1;
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [low[i], low[i + 1], high[i + 1], high[i]];
    quad([...a, z], [...b, z], [...c, z], [...d, z]);
    quad([...b, -z], [...a, -z], [...d, -z], [...c, -z]);
    quad([...a, -z], [...b, -z], [...b, z], [...a, z]);
    quad([...d, z], [...c, z], [...c, -z], [...d, -z]);
  }
  quad([...low[0], -z], [...low[0], z], [...high[0], z], [...high[0], -z]);
  quad([...low[last], z], [...low[last], -z], [...high[last], -z], [...high[last], z]);
  return fromPositions(verts);
}

/** A roof with its gable to the view, shut underneath. */
function gable(half: number, rise: number, baseY: number, depth: number): BufferGeometry {
  const z = depth / 2;
  const [l, r, t] = [[-half, baseY], [half, baseY], [0, baseY + rise]];
  return fromPositions([
    ...l, z, ...r, z, ...t, z, ...r, -z, ...l, -z, ...t, -z,
    ...r, z, ...r, -z, ...t, -z, ...r, z, ...t, -z, ...t, z,
    ...l, -z, ...l, z, ...t, z, ...l, -z, ...t, z, ...t, -z,
    ...l, -z, ...r, -z, ...r, z, ...l, -z, ...r, z, ...l, z,
  ]);
}

type XZ = readonly [x: number, z: number];
/** One flat side of a wall, from its left foot to its right as seen from outside, and the same at its top. */
interface Face { left: XZ; right: XZ; topLeft: XZ; topRight: XZ; y0: number; y1: number }

const COURSE_M = 0.46;
const STONE_M = 0.82;
/** A group of stones spares about this much of the wall above it. */
const GROUP_SPARES_M = 1.1;

/**
 * The few stones a mason left showing, in groups (M235, run 649). From the view a
 * plain wall is an outline, which is all it has to be; from twenty metres, where
 * the lane passes it, it was a blank slab. Each is a flat shape on a darker one:
 * four triangles. `clear` says where there is a window or a door.
 */
function setStones(face: Face, rand: Rand, clear: (x: number, y: number, z: number) => boolean): { stone: number[]; mortar: number[] } {
  const stone: number[] = [];
  const mortar: number[] = [];
  const { left, right, topLeft, topRight, y0, y1 } = face;
  const wide = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const [nx, nz] = [-(right[1] - left[1]) / wide, (right[0] - left[0]) / wide];
  const at = (u: number, y: number, out: number): number[] => {
    const t = (y - y0) / (y1 - y0);
    const a = [left[0] + (topLeft[0] - left[0]) * t, left[1] + (topLeft[1] - left[1]) * t];
    const b = [right[0] + (topRight[0] - right[0]) * t, right[1] + (topRight[1] - right[1]) * t];
    const k = u / wide;
    return [a[0] + (b[0] - a[0]) * k + nx * out, y, a[1] + (b[1] - a[1]) * k + nz * out];
  };
  const quad = (into: number[], l: number, r: number, low: number, high: number, out: number, skew: number): void => {
    const [a, b, c, d] = [at(l, low, out), at(r, low + skew, out), at(r - skew, high, out), at(l + skew, high - skew, out)];
    into.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  for (let y = y0 + rand() * GROUP_SPARES_M; y < y1 - COURSE_M;) {
    const before = stone.length;
    // Two, then one or two over the joint, then perhaps one.
    let middle = wide * (0.15 + rand() * 0.7);
    for (const many of [2, rand() < 0.5 ? 1 : 2, rand() < 0.5 ? 0 : 1]) {
      for (let i = 0; i < many; i++) {
        const w = STONE_M * (0.72 + rand() * 0.5);
        const h = COURSE_M * (0.74 + rand() * 0.16);
        const l = Math.max(0.05, middle + (i - many / 2) * STONE_M);
        const r = Math.min(wide - 0.05, l + w);
        const [x, , z] = at((l + r) / 2, y, 0);
        if (r - l < 0.28 || y + h > y1 - 0.08 || !clear(x, y + h / 2, z)) continue;
        const skew = (rand() - 0.5) * 0.09;
        quad(mortar, Math.max(0, l - 0.04), Math.min(wide, r + 0.05), y - 0.07, y + h + 0.02, 0.03, skew);
        quad(stone, l, r, y, y + h, 0.06, skew);
      }
      y += COURSE_M;
      middle += (rand() - 0.5) * STONE_M;
    }
    // A group that fell on a window is tried again just over it.
    if (stone.length > before) y += GROUP_SPARES_M * (0.6 + rand() * 0.8);
  }
  return { stone, mortar };
}

/** Where each of them meets the ground, as rounds and boxes: `x, z`, then half its width and half its depth. */
export const FEET: Record<ViewPlaceKind, ReadonlyArray<{ x: number; z: number; w: number; d: number; round?: boolean }>> = {
  windmill: [{ x: 0, z: 0, w: 2.3, d: 2.3, round: true }],
  tower: [{ x: 0, z: 0, w: 1.75, d: 1.75, round: true }],
  castle: [{ x: -3.3, z: 0, w: 1.85, d: 1.85, round: true }, { x: 3.3, z: 0, w: 1.85, d: 1.85, round: true }, { x: 0, z: 0, w: 1.5, d: 0.5 }],
  belfry: [-2.45, 2.45].map((x) => ({ x, z: 0, w: 0.9, d: 1 })),
  arches: [-4.05, -1.35, 1.35, 4.05].map((x) => ({ x, z: 0, w: 0.6, d: 0.95 })),
};
/** Half a doorway, where nothing grows. */
const DOOR_HALF_M: Partial<Record<ViewPlaceKind, number>> = { windmill: 0.7, tower: 0.7, castle: 1 };

/** Where grass grows up against it, in its own frame: about `everyM` apart along each foot. */
export function footGrass(kind: ViewPlaceKind, everyM: number, rand: Rand): Array<{ x: number; z: number }> {
  const spots: Array<{ x: number; z: number }> = [];
  for (const { x, z, w, d, round } of FEET[kind]) {
    const length = round ? Math.PI * 2 * w : 4 * (w + d);
    const count = Math.round(length / everyM);
    for (let i = 0; i < count; i++) {
      // Thick at the wall, and thinner out from it.
      const out = 0.02 + rand() ** 2 * 0.75;
      let [px, pz] = [0, 0];
      if (round) {
        const angle = ((i + rand()) / count) * Math.PI * 2;
        [px, pz] = [Math.cos(angle) * (w + out), Math.sin(angle) * (d + out)];
      } else {
        let along = ((i + rand()) / count) * length;
        const sides: ReadonlyArray<[number, number, number, number, number]> = [[2 * w, -w, d + out, 1, 0], [2 * d, w + out, d, 0, -1], [2 * w, w, -d - out, -1, 0], [2 * d, -w - out, -d, 0, 1]];
        for (const [side, sx, sz, dx, dz] of sides) {
          if (along < side) { [px, pz] = [sx + dx * along, sz + dz * along]; break; }
          along -= side;
        }
      }
      if (pz > 0 && Math.abs(x + px) < (DOOR_HALF_M[kind] ?? 0)) continue;
      spots.push({ x: x + px, z: z + pz });
    }
  }
  return spots;
}

export function viewPlaceGeometry(kind: ViewPlaceKind): BufferGeometry {
  const rand = mulberry32(211);
  const stones = mulberry32(649);
  const parts: BufferGeometry[] = [];
  const add = (surface: SurfaceName, geometry: BufferGeometry, hex: number, x = 0, z = 0): void => {
    translateXZ(geometry, x, z);
    parts.push(made(surface, paint(geometry, hex, 0.05, rand)));
  };
  const round = (top: number, foot: number, height: number, baseY: number, sides = 8): BufferGeometry => {
    const wall = taperedCylinder(top, foot, height, sides, rand, Math.PI / 8);
    translateY(wall, baseY);
    return wall;
  };
  const openings = [...PANES[kind], ...DOORS[kind] ?? []];
  const clear = (x: number, y: number, z: number): boolean =>
    z < -2 || openings.every(([px, py, , w, h]) => Math.abs(x - px) > w / 2 + 0.5 || Math.abs(y - py) > h / 2 + 0.42);
  const set = (face: Face, wall: number): void => {
    const { stone, mortar } = setStones(face, stones, clear);
    if (stone.length === 0) return;
    parts.push(made('stone', paint(fromPositions(mortar), MORTAR[wall])));
    // Each its own colour, both its triangles the same.
    for (let i = 0; i < stone.length; i += 18) {
      const hexes = SET_IN[wall];
      parts.push(made('stone', paint(fromPositions(stone.slice(i, i + 18)), hexes[Math.floor(stones() * hexes.length)])));
    }
  };
  /** On a round wall: every side but those turned away from the lane. */
  const setRound = (top: number, foot: number, height: number, baseY: number, from: number, wall: number, x = 0, sides = 8): void => {
    for (let i = 0; i < sides; i++) {
      const corner = (k: number, radius: number): XZ => {
        const angle = (k / sides) * Math.PI * 2 + Math.PI / 8;
        return [x + Math.cos(angle) * radius, Math.sin(angle) * radius];
      };
      if (Math.sin(((i + 0.5) / sides) * Math.PI * 2 + Math.PI / 8) < -0.1) continue;
      const low = foot + (top - foot) * ((from - baseY) / height);
      set({ left: corner(i + 1, low), right: corner(i, low), topLeft: corner(i + 1, top), topRight: corner(i, top), y0: from, y1: baseY + height }, wall);
    }
  };
  /** On a square one: its front, and its two ends. */
  const setSquare = (x: number, z: number, w: number, d: number, y0: number, y1: number, wall: number, ends = true): void => {
    const [l, r, f, b] = [x - w / 2, x + w / 2, z + d / 2, z - d / 2];
    const upright = (left: XZ, right: XZ): void => set({ left, right, topLeft: left, topRight: right, y0, y1 }, wall);
    upright([l, f], [r, f]);
    if (!ends) return;
    upright([l, b], [l, f]);
    upright([r, f], [r, b]);
  };
  const flag = (baseY: number, x = 0, z = 0): void => {
    const { pole, cloth } = pennant(baseY);
    add('wood', pole, DARK, x, z);
    add('wood', cloth, FLAG, x, z);
  };

  if (kind === 'windmill') {
    add('stone', round(1.45, 2.25, 6.4 + FOOTING_M, -FOOTING_M), LIME);
    add('stone', round(2.12, 2.3, 0.9, 0), STONE);
    add('wood', spire(1.85, 2.1, 6.3), TILE);
    // The axle comes out of the cap toward the view.
    const axle = box(0.4, 0.4, 1.5);
    translateY(axle, MILL_HUB.y - 0.2);
    add('wood', axle, DARK, 0, 1.2);
    add('wood', pane(DOORS.windmill![0], 0, 0.06), DARK);
    setRound(1.45, 2.25, 6.4 + FOOTING_M, -FOOTING_M, 1.0, LIME);
  } else if (kind === 'tower') {
    add('stone', round(1.35, 1.7, 7.6 + FOOTING_M, -FOOTING_M), STONE);
    // The room at the top stands out past the wall that carries it.
    add('stone', round(1.85, 1.35, 0.7, 7.4), STONE);
    add('stone', round(1.8, 1.85, 1.9, 8.1), LIME);
    add('wood', spire(2.35, 3.7, 9.9), SLATE);
    flag(13.3);
    add('wood', pane(DOORS.tower![0], 0, 0.1), DARK);
    setRound(1.35, 1.7, 7.6 + FOOTING_M, -FOOTING_M, 0.2, STONE);
  } else if (kind === 'belfry') {
    for (const side of [-1, 1]) {
      const pier = box(1.4, 4.2 + FOOTING_M, 1.6);
      translateY(pier, -FOOTING_M);
      add('stone', pier, LIME, side * 2.45);
      const foot = box(1.8, 0.8 + FOOTING_M, 2.0);
      translateY(foot, -FOOTING_M);
      add('stone', foot, STONE, side * 2.45);
      setSquare(side * 2.45, 0, 1.4, 1.6, 0.95, 6.5, LIME);
    }
    add('stone', archWall(0, 3.15, 1.75, 4.2, 6.7, 1.6), LIME);
    add('wood', gable(4.0, 3.0, 6.7, 2.3), SLATE);
    const beam = box(3.2, 0.3, 0.35);
    translateY(beam, BELL_PIVOT.y - 0.1);
    add('wood', beam, DARK);
    flag(9.5);
  } else if (kind === 'arches') {
    for (const x of [-4.05, -1.35, 1.35, 4.05]) {
      const pier = box(0.8, 4.3 + FOOTING_M, 1.5);
      translateY(pier, -FOOTING_M);
      add('stone', pier, STONE, x);
      const foot = box(1.15, 0.7 + FOOTING_M, 1.9);
      translateY(foot, -FOOTING_M);
      add('stone', foot, STONE, x);
      setSquare(x, 0, 0.8, 1.5, 0.85, 4.2, STONE);
    }
    for (const x of ARCHES) {
      add('stone', archWall(x, 1.35, 0.95, 4.3, 6.1, 1.4), STONE);
      add('stone', archRing(x, 0.95, 1.27, 4.3, 1.7), LIME);
      const chain = box(0.1, 1.5, 0.1);
      translateY(chain, 3.8);
      add('wood', chain, DARK, x);
    }
    // The upper row, as much of it as the years have left: down in steps to the right.
    const ledge = box(8.9, 0.3, 1.8);
    translateY(ledge, 6.1);
    add('stone', ledge, LIME);
    add('stone', archWall(-3.0, 1.1, 0.6, 7.2, 8.4, 1.1), STONE);
    for (const [x, height, w] of [[-3.85, 0.8, 0.5], [-2.15, 0.8, 0.5], [-1.3, 1.5, 0.9], [-0.6, 0.8, 0.8]]) {
      const block = box(w, height, 1.1);
      translateY(block, 6.4);
      add('stone', block, STONE, x);
    }
    for (const [x, y, w] of [[-3.0, 8.35, 1.9], [2.3, 6.38, 3.2]]) {
      const moss = box(w, 0.26, 1.3);
      translateY(moss, y);
      add('foliage', moss, MOSS, x);
    }
  } else {
    for (const side of [-1, 1]) {
      add('stone', round(1.45, 1.65, 6.0 + FOOTING_M, -FOOTING_M), STONE, side * 3.3);
      // A wider foot, as the mill has: a wall does not go straight into a field.
      add('stone', round(1.66, 1.85, 0.75 + FOOTING_M, -FOOTING_M), LIME, side * 3.3);
      setRound(1.45, 1.65, 6.0 + FOOTING_M, -FOOTING_M, 0.9, STONE, side * 3.3);
      add('wood', spire(1.95, 2.9, 5.9), TILE, side * 3.3);
      flag(8.5, side * 3.3);
    }
    const wall = box(5.4, 3.7 + FOOTING_M, 1.0);
    translateY(wall, -FOOTING_M);
    add('stone', wall, LIME);
    const keep = box(4.0, 8.0 + FOOTING_M, 2.4);
    translateY(keep, -FOOTING_M);
    add('stone', keep, LIME, 0, -1.5);
    // Teeth along both tops: the one mark that says castle and not church.
    for (const x of [-1.6, -0.55, 0.55, 1.6]) {
      const low = box(0.5, 0.55, 1.0);
      translateY(low, 3.7);
      add('stone', low, LIME, x);
      const high = box(0.55, 0.7, 2.4);
      translateY(high, 8.0);
      add('stone', high, LIME, x, -1.5);
    }
    add('wood', pane(DOORS.castle![0], 0, 0.08), DARK);
    setSquare(0, 0, 3.8, 1, 0.2, 3.7, LIME, false);
    setSquare(0, -1.5, 4, 2.4, 4.4, 8, LIME);
  }
  for (const each of PANES[kind]) {
    add('wood', pane(each, 0.24, 0.05), DARK);
    add('glass', pane(each, 0, 0.09), GLASS);
  }
  return finish(parts);
}

/** The same windows lit, just proud of the dark ones. */
export function viewPlaceLampGeometry(kind: ViewPlaceKind): BufferGeometry {
  return finish(PANES[kind].map((each) => made('glass', paint(pane(each, 0, 0.12), LIT))));
}

/** The great bell, hung from its own zero, so that it swings about it. */
export function bellGeometry(): BufferGeometry {
  const rand = mulberry32(83);
  const parts: BufferGeometry[] = [];
  const ring = (top: number, foot: number, height: number, baseY: number, hex: number): void => {
    const part = taperedCylinder(top, foot, height, 12, rand, 0);
    translateY(part, baseY);
    parts.push(made('varnish', paint(part, hex)));
  };
  ring(0.12, 0.12, 0.35, -0.35, DARK);
  ring(0.3, 0.55, 0.3, -0.6, BRASS);
  ring(0.55, 0.75, 0.85, -1.45, BRASS);
  ring(0.75, 1.12, 0.45, -1.9, BRASS);
  ring(1.12, 1.12, 0.14, -2.04, FLAG);
  ring(0.2, 0.24, 0.3, -2.3, DARK);
  return finish(parts);
}

/** Four sails about the hub, in the plane that faces the view. */
export function millSailsGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const hub = box(0.6, 0.6, 0.3);
  translateY(hub, -0.3);
  parts.push(made('wood', paint(hub, DARK)));
  for (let i = 0; i < 4; i++) {
    const spar = box(0.18, SAIL_M, 0.14);
    const cloth = box(0.95, SAIL_M - 1.1, 0.06);
    translateY(cloth, 0.95);
    translateXZ(cloth, 0.52, 0);
    for (const [part, hex] of [[spar, DARK], [cloth, 0xf4e8cc]] as const) {
      part.rotateZ((i * Math.PI) / 2);
      parts.push(made('wood', paint(part, hex)));
    }
  }
  return finish(parts);
}
