/**
 * The three things a view can look at (`viewPlace.ts`), front toward +Z, feet at
 * y = 0 with a footing below it for sloping ground. Seen from fifty metres, so
 * each is a few big shapes: an outline, a warm or a cool roof, lit windows.
 */
import { BufferGeometry } from 'three';
import { mulberry32 } from '../../core/rng';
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

/** Where the sails turn, in the windmill's own frame. */
export const MILL_HUB = { x: 0, y: 7.1, z: 2.0 };
const SAIL_M = 4.3;

type Pane = readonly [x: number, y: number, z: number, w: number, h: number];

const PANES: Record<ViewPlaceKind, readonly Pane[]> = {
  windmill: [[0, 4.1, 1.66, 0.75, 0.95], [-0.75, 2.1, 1.78, 0.6, 0.8]],
  tower: [[0, 9.0, 1.72, 0.8, 1.15], [0, 5.6, 1.42, 0.55, 0.95], [0.35, 2.9, 1.52, 0.55, 0.95]],
  castle: [[-3.3, 4.5, 1.72, 0.55, 0.95], [3.3, 4.5, 1.72, 0.55, 0.95], [-0.7, 6.6, -0.12, 0.6, 1.0], [0.7, 6.6, -0.12, 0.6, 1.0]],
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

export function viewPlaceGeometry(kind: ViewPlaceKind): BufferGeometry {
  const rand = mulberry32(211);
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
    add('wood', pane([0.55, 0.9, 2.02, 0.95, 1.8], 0, 0.06), DARK);
  } else if (kind === 'tower') {
    add('stone', round(1.35, 1.7, 7.6 + FOOTING_M, -FOOTING_M), STONE);
    // The room at the top stands out past the wall that carries it.
    add('stone', round(1.85, 1.35, 0.7, 7.4), STONE);
    add('stone', round(1.8, 1.85, 1.9, 8.1), LIME);
    add('wood', spire(2.35, 3.7, 9.9), SLATE);
    flag(13.3);
    add('wood', pane([-0.2, 1.0, 1.5, 1.0, 2.0], 0, 0.1), DARK);
  } else {
    for (const side of [-1, 1]) {
      add('stone', round(1.45, 1.65, 6.0 + FOOTING_M, -FOOTING_M), STONE, side * 3.3);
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
    add('wood', pane([0, 1.2, 0.5, 1.6, 2.4], 0, 0.08), DARK);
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
