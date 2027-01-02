/**
 * The world, built in chunks along the road and streamed as the bard walks.
 *
 * The central decision here is that the terrain is a **ribbon in road
 * space**, not a heightmap in world space. Each chunk is a grid of
 * (distance-along-road, offset-across-road) samples pushed out to world
 * positions. Three things fall out of that for free:
 *
 * - The road corridor is *always* covered at full resolution, however the
 *   road bends. A world-space grid has to either be uniformly dense
 *   everywhere (wasteful) or risk the road crossing a coarse cell.
 * - Detail can be concentrated where the player looks. The lateral samples
 *   are distributed on a power curve, so the first ten metres either side
 *   of the road get most of the vertices and the far hills get very few.
 * - Streaming is one-dimensional. "Which chunks do I need" is a range on
 *   `s`, not a quadtree.
 *
 * Scatter (grass, ferns, flowers, rocks, trees) is GPU-instanced, one draw
 * call per kind per chunk, with per-instance colour so a single call can
 * cover a whole biome's worth of greens. Instances are placed from a
 * chunk-derived seed, so chunk 12 contains exactly the same trees whether
 * you walked to it or the camera streamed it in from behind you — which
 * matters because a player who turns around must not find a different wood.
 */

import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type ShaderMaterial,
} from 'three';
import {
  biomeAt,
  sampleRoad,
  terrainHeight,
  terrainSlope,
  type DailyRoad,
  type GroundSlope,
  type RoadSample,
  type RoadStopKind,
} from '../../core/road';

import { fbm1D, mulberry32, randRange, subSeed, weightedPick, type Rand } from '../../core/rng';
import { createFoliageMaterial, createPainterlyMaterial, type PainterlyGlobals } from '../painterly';
import { CAMP_BARE_M, campfireLayout, festivalCentre, hidesFire, isTrodden, roadOffset, type CampfireLayout } from '../scenes/campfireLayout';
import {
  buskPitchGeometry,
  cachedGeometry,
  chapelGeometry,
  COTTAGE_HALF_DEPTH_M,
  COTTAGE_HALF_LENGTH_M,
  cottageGeometry,
  cottageLampGeometry,
  placedTogether,
  fallenLogGeometry,
  fernGeometry,
  flowerGeometry,
  grassTuftGeometry,
  lanternGlowGeometry,
  pebbleGeometry,
  reedClumpGeometry,
  rockGeometry,
  shrubGeometry,
  smokeColumnGeometry,
  standingStoneGeometry,
  treeGeometry,
  trilithonGeometry,
  waysideCairnGeometry,
  type LandmarkOptions,
} from './geometry';
import { BRIDGE_CLEAR_M, BRIDGE_HALF_WIDTH_M, bridgeAt, bridgeGeometry, laneRoom, meetingsByRiver, onPlanks, riverHeard, riverSideAt } from './bridge';
import { STOP_HALT_M } from '../viewStaging';
import { isSeenThrough, VIEW_PLACE_AHEAD_M, VIEW_PLACE_RIGHT_M, viewPlaceOfLeg, viewPlaces, viewSide, type ViewPlace, type ViewPlaceKind } from './viewPlace';
import { BELL_PIVOT, bellGeometry, footGrass, MILL_HUB, millSailsGeometry, viewPlaceGeometry, viewPlaceLampGeometry } from './viewPlaceGeometry';
import { mixColor, paletteFor, type BiomePalette, type LandmarkKind } from './palette';

/**
 * The road's world Z.
 *
 * `core/road` parameterises the centreline so that `dz/ds` is 1 by
 * construction — the road runs down +Z and meanders in X — which means a
 * sample's world Z *is* its `s`. That also means `s` is strictly a Z
 * coordinate rather than a true arc length (the real arc is longer by
 * `sqrt(1 + (dx/ds)^2)`, at most a fraction of a percent at this curvature).
 * Nothing here needs true arc length, and the simplification is what lets
 * terrain sampling invert position to `s` for free. This accessor exists so
 * the assumption is stated in one place rather than assumed in twenty.
 */
function roadZ(sample: RoadSample): number {
  return sample.s;
}

/** Metres of road per chunk. Exported for the wayside-sentinel cadence test. */
export const CHUNK_LENGTH = 60;
/**
 * Half-width of the terrain ribbon, metres — and, since the ribbon is the
 * furthest built thing in the world, how far the ground reaches before the
 * sky dome takes over.
 *
 * Exported because the aerial perspective has to be stated against it. Fog
 * range was previously set as a multiple of the quality tier's view
 * distance, and both settings it has had put the near plane at or beyond
 * this number: at 0.55x it was 165 m and at 1.1x it was 330, so on the
 * high tier the world had *no* aerial perspective at all — smoothstep's
 * lower edge sat exactly where the geometry ran out. Air is a property of
 * the place, not of the machine drawing it.
 */
export const TERRAIN_REACH = 165;
const HALF_WIDTH = TERRAIN_REACH;
/**
 * Samples along the road within a chunk.
 *
 * Seventeen rather than thirteen, which is 3.75 m apart. The ground's
 * colour drift is carried in vertex colour and so is limited by this
 * spacing: at 5 m the mid-range patches were aliasing into a flat wash,
 * which is most of why the meadow used to have nothing in it at any scale.
 */
const ALONG_SAMPLES = 17;
/**
 * Half-width of the packed road surface, metres.
 *
 * Narrowed from 2.3 m after a phone-portrait frame showed the road as a
 * featureless tan expanse filling the lower half of the picture. Some of
 * that is unavoidable perspective — a camera 2.4 m up and 4 m back sees the
 * ground a couple of metres in front of it, and at a portrait field of view
 * that is a strip barely a metre wide, so whatever is underfoot fills the
 * bottom of the frame whatever its width.
 *
 * The fix is therefore not only to narrow it but to make sure the thing
 * underfoot has something *in* it. A 3.4 m cart track with grass reaching
 * the ruts reads as a path worn by use; a 4.6 m one with a bare shoulder
 * either side reads as a beach, which is the note the frame earned.
 */
export const ROAD_HALF_WIDTH = 1.7;
/** Where the worn shoulder finishes blending back into grass. */
const SHOULDER = 2.9;

/**
 * Where the wheels have been, as a lateral offset and a half-width.
 *
 * Defined here rather than beside the scatter bands that used to own them,
 * because the mesh needs them before `NEAR_OFFSETS` is built: the rut is now
 * a shape in the ground and not only a stripe painted on it, so the ribbon
 * has to put a column on its floor and one on each of its lips.
 *
 * `0.58`, and the ribbon's own rut column used to be `0.55`. That is the
 * whole reason the rut never quite read: the darkest point of the painted
 * ramp sat 5 cm off the nearest vertex, so the tent the mesh interpolated
 * peaked at 88 per cent of the ramp's depth and a little to the inside of
 * where the scatter's keep-out band thought the rut was.
 * Three constants for one rut; they agree now.
 */
export const RUT_CENTRE = ROAD_HALF_WIDTH * 0.58;
export const RUT_HALF = 0.42;

/**
 * How deep the worn rut is cut into the carriageway, metres.
 *
 * A rut is here for its *normal*, not as a hole: the raised cosine below is
 * steepest at `pi * depth / (2 * half)`, a slope of 0.037, about 2 degrees.
 * It must stay under the height of the sun at the hour a leg opens. At 2.2 cm
 * (5 degrees, run 522) the opening sun was no higher than a wall is steep, so
 * one side of each rut was out of the light and the other faced it: navy and
 * rust stripes for the length of the road, in the first picture (run 589).
 * The bard walks the crown (`FOOTFALL_HALF`) and never enters one.
 */
export const RUT_DEPTH_M = 0.01;

/**
 * The lane's colours across (run 522): two worn tracks with grass between them.
 *
 * The ruts were 58 per cent black-brown and 7 cm deep, chosen when the near
 * frame needed a dark mark. On an upright phone that made them the largest and
 * darkest thing on screen, two trenches under a bard who is meant to be on a
 * pleasant walk. The grass is the structure now, and the tracks only a shade
 * deeper than the earth they are worn in.
 */
const RUT_SHADE = 0.2;
/** How much of the meadow is in the middle strip, and where it is full and gone. */
const CROWN_GREEN = 0.7;
const CROWN_GRASS = 0.45;
const CROWN_EDGE = RUT_CENTRE - RUT_HALF * 0.5;

/** The steepest a bedded prop is laid over, as a slope. tan(30 deg). */
const BEDDED_MAX_SLOPE = 0.577;
/** Where along a fallen log the ground is asked for, and how far it is pressed in, m:
 * past the undercut of its round side, which is what looks like air under it. */
const LIE_AT = Array.from({ length: 11 }, (_, i) => i / 10);
const LIE_SUNK_M = 0.15;

/**
 * The rut's profile: how far the carriageway drops at lateral offset `u`,
 * and the slope of that drop.
 *
 * A raised cosine rather than a linear V, for the reason this file has now
 * learned twice about clamped ramps: a V has a corner at its floor and two
 * more at its lips, and a corner in a height field sampled at vertices is a
 * crease that survives every amount of tuning. The cosine meets flat ground
 * with zero slope at both lips and has zero slope at its floor, so the rut
 * has no edge anywhere except the one its own shading draws.
 *
 * `rutSlope` is `d(drop)/du` and exists because the ribbon's normals are
 * taken by central difference at a one-metre step — which is wider than the
 * whole rut, and would therefore smooth a feature 0.84 m across into
 * precisely nothing. The rut's contribution to the normal is added
 * analytically instead. See `buildTerrain`.
 */
export function rutDrop(u: number): number {
  const d = Math.abs(Math.abs(u) - RUT_CENTRE);
  if (d >= RUT_HALF) return 0;
  return -RUT_DEPTH_M * 0.5 * (1 + Math.cos((Math.PI * d) / RUT_HALF));
}

/**
 * The height of the ground *as drawn*, at any world point.
 *
 * `terrainHeight` stays the one authority on the landform and is what places
 * the bard, the camera and everything off the road. This is that plus the
 * rut, and it is what anything standing on the carriageway has to use — a
 * figure who stops in a wheel rut is otherwise standing a little above the ground
 * the player can see under their boots.
 *
 * The lateral offset is taken as the horizontal distance from the centreline,
 * which is the same approximation `terrainHeight` makes for the corridor: it
 * differs from the true perpendicular by cos(heading), a couple of per cent
 * through the sharpest bend this road can make.
 */
export function roadSurfaceHeight(road: DailyRoad, x: number, z: number): number {
  return terrainHeight(road, x, z) + rutDrop(x - sampleRoad(road, z).x);
}

export function rutSlope(u: number): number {
  const au = Math.abs(u);
  const d = Math.abs(au - RUT_CENTRE);
  if (d >= RUT_HALF) return 0;
  // d(drop)/dd, then chained through the two absolute values.
  const dDrop = RUT_DEPTH_M * 0.5 * (Math.PI / RUT_HALF) * Math.sin((Math.PI * d) / RUT_HALF);
  return dDrop * Math.sign(au - RUT_CENTRE) * Math.sign(u || 1);
}

/**
 * Lateral sample offsets, precomputed once.
 *
 * The near half is a hand-placed list, not a curve. The road's colour is
 * carried in vertex colour (so it cannot z-fight the ground it lies on),
 * which means the edge of the carriageway is only as sharp as the vertex
 * nearest to it — and under the old power curve the nearest vertices to a
 * 2.3 m road edge sat at 0.87 m and 2.53 m, so the road faded out over
 * nearly two metres and read as a stain rather than as a lane. Placing
 * vertices *on* the rut, the carriageway edge and the end of the shoulder
 * costs eight more columns and buys a road with an edge.
 *
 * Past the verge a power curve takes over, which is what lets this stay
 * dense where the player looks and still reach the horizon.
 *
 * It has to be sorted, and it was not. When the carriageway was narrowed
 * from 2.3 m to 1.7 m the two named offsets moved and the hand-placed ones
 * around them did not, which left the list running 1.85, 1.70, 2.90, 3.55,
 * 2.90 — two strips of ground folded back on themselves. A folded quad has a
 * normal pointing anywhere at all, so each fold came out as a hairline of
 * wrongly-lit ground running from the bard's feet to the vanishing point:
 * dead straight, crossing most of the frame, and with no landform under it.
 * Anything added here has to keep the order.
 */
const NEAR_OFFSETS = [
  0,
  // The wheel rut: lip, wall, floor, wall, lip. All five are derived from the
  // same two constants the rut's own profile uses, so the ribbon cannot drift
  // away from the shape it is meant to be carrying.
  //
  // The two WALL columns are the ones that matter and they are the ones the
  // first version left out. A raised cosine has zero slope at its floor and
  // zero slope at both lips — those are exactly the three places a rut's
  // shading has nothing to say — so a ribbon sampled only there carries a
  // dip in its positions and a dead flat normal everywhere, and renders
  // as ground that is not there. Measured off the live scene before the walls
  // went in: every column across the carriageway reported the same 5.3 degree
  // normal tilt, in the build with the rut and in the build without it, while
  // the positions differed by the full depth. The walls are where the slope
  // reaches its maximum, and they are the whole feature.
  RUT_CENTRE - RUT_HALF,
  RUT_CENTRE - RUT_HALF * 0.5,
  RUT_CENTRE,
  RUT_CENTRE + RUT_HALF * 0.5,
  RUT_CENTRE + RUT_HALF,
  // the edge of the packed surface, and the worn shoulder beyond it
  ROAD_HALF_WIDTH,
  2.1,
  2.5,
  SHOULDER,
  3.7,
  5.3,
  7.0,
  9.5,
  12.5,
];
const FAR_SAMPLES = 12;
/**
 * Exponent on the far half of the curve. At 2.6 — which is what the whole
 * ribbon used to use — the samples between twenty and seventy metres were
 * thirty metres apart, so a forty-metre patch of colour drift fell between
 * two vertices and simply did not exist. 1.8 puts a sample every four to
 * twelve metres out to seventy, which is the band the eye actually reads,
 * and still lets the outermost reach the horizon.
 */
const FAR_FALLOFF = 1.8;

export const ACROSS_OFFSETS = (() => {
  const half = NEAR_OFFSETS.slice();
  const last = half[half.length - 1];
  for (let i = 1; i <= FAR_SAMPLES; i++) {
    const t = i / FAR_SAMPLES;
    half.push(last + Math.pow(t, FAR_FALLOFF) * (HALF_WIDTH - last));
  }
  const offsets: number[] = [];
  for (let i = half.length - 1; i >= 1; i--) offsets.push(-half[i]);
  for (const u of half) offsets.push(u);
  return offsets;
})();
const ACROSS_SAMPLES = ACROSS_OFFSETS.length;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * The per-channel ratio `a / b`, as a colour.
 *
 * This exists to get the tree trunks out of a hole. A tree is one instanced
 * mesh, so its per-instance colour multiplies *every* vertex — trunk
 * included. When that colour was the canopy green, bark came out as green
 * times brown, which is near black, and every tree in the world stood on a
 * charred stick.
 *
 * The fix is to bake both real colours into the geometry's vertex colours
 * and let the instance colour be a near-white *tint* instead. This function
 * gives the dark end of that tint: multiply it by the lighter canopy colour
 * and you land exactly on the darker one, so the full canopy spread is
 * still reachable while the trunk only ever gets scaled between its own
 * colour and a shaded version of it.
 */
function channelRatio(a: number, b: number): number {
  const channel = (shift: number): number => {
    const denominator = (b >> shift) & 0xff;
    if (denominator === 0) return 0xff;
    return Math.max(0, Math.min(255, Math.round((((a >> shift) & 0xff) / denominator) * 255)));
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** `Color.setHex`'s answer for each of the 256 a channel can be. The ground asks nine times a vertex. */
const LINEAR = Float32Array.from({ length: 256 }, (_, v) => new Color().setHex(v).b);

function writeLinear(into: Float32Array, at: number, hex: number): void {
  into[at] = LINEAR[(hex >> 16) & 0xff];
  into[at + 1] = LINEAR[(hex >> 8) & 0xff];
  into[at + 2] = LINEAR[hex & 0xff];
}

/** The triangles of a chunk's ground, by its rows: the same for every chunk of that many. */
const ribbonIndices = new Map<number, Uint16Array>();

function ribbonIndex(rows: number, cols: number): Uint16Array {
  const known = ribbonIndices.get(rows * 1000 + cols);
  if (known) return known;
  const out = new Uint16Array((rows - 1) * (cols - 1) * 6);
  let i = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const d = a + cols;
      out.set([a, d, a + 1, a + 1, d, d + 1], i);
      i += 6;
    }
  }
  ribbonIndices.set(rows * 1000 + cols, out);
  return out;
}

/**
 * Choose one of a kind's allowed bands, weighted by how wide it is, so a
 * band twice as wide gets twice the plants and the density figure means the
 * same thing in every band.
 *
 * The single-band case returns without drawing at all. That is deliberate:
 * every kind that existed before bands did takes this path, so their random
 * streams are untouched and the meadow does not reshuffle itself the day
 * the road gains a crown.
 */
function pickZone(
  rand: Rand,
  zones: Array<[number, number]>,
  totalWidth: number,
): [number, number] {
  if (zones.length === 1) return zones[0];
  let remaining = rand() * totalWidth;
  for (const zone of zones) {
    remaining -= zone[1] - zone[0];
    if (remaining <= 0) return zone;
  }
  return zones[zones.length - 1];
}

function smoothstep(edge0: number, edge1: number, v: number): number {
  const t = clamp01((v - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * The verge.
 *
 * Everything scattered here keeps at least this far off the centreline, and
 * the taller a thing is the further out it starts. Without it, scatter sat
 * against the carriageway and the first ten metres of the view were blocked
 * by a fern — which is a shame in a game whose whole subject is the road
 * ahead. Grass comes right up to the packed edge, flowers a metre further,
 * anything knee-high or taller stands back beyond the shoulder.
 */
const VERGE = {
  grass: ROAD_HALF_WIDTH + 0.15,
  flower: ROAD_HALF_WIDTH + 1.0,
  rock: ROAD_HALF_WIDTH + 2.4,
  fern: ROAD_HALF_WIDTH + 2.6,
  reed: ROAD_HALF_WIDTH + 3.0,
  shrub: ROAD_HALF_WIDTH + 3.6,
  log: ROAD_HALF_WIDTH + 4.6,
  tree: ROAD_HALF_WIDTH + 5.5,
};

/*
 * The rut the scatter keeps out of is the same rut the ground is cut into
 * and the same rut the shader darkens: `RUT_CENTRE` and `RUT_HALF` are
 * defined once, up beside `rutDrop`. Nothing grows in a wheel rut and
 * nothing loose stays in one, so anything the scatter puts there reads as
 * the bard wading rather than walking.
 */
/**
 * Where the bard's boots fall.
 *
 * He walks the centreline exactly — `RoadStage` puts him on `sampleRoad`'s
 * own `x` with no lateral offset — so the middle of the crown is the one
 * strip of road that must stay bare however much the rest of it gains.
 */
export const FOOTFALL_HALF = 0.29;

/**
 * The carriageway, as the bands that are left once the ruts and the bard's
 * own feet are taken out of it.
 *
 * The crown band is only a quarter of a metre wide per side, which sounds
 * like nothing until you remember that this is the surface two metres from
 * the camera at all times: at a portrait field of view a strip that narrow
 * still crosses a good fraction of the frame. It is also exactly where
 * grass survives on a real cart track, between the wheels and beside the
 * walker, which is the whole reason a worn lane reads as worn rather than
 * as a trench dug through a field.
 */
const CROWN_BAND: [number, number] = [FOOTFALL_HALF, RUT_CENTRE - RUT_HALF];
/** The outer lip of the packed surface, out to where the meadow takes over. */
const EDGE_BAND: [number, number] = [RUT_CENTRE + RUT_HALF, VERGE.grass];
/** Loose stone spills a little further onto the shoulder than grass does. */
const STONE_BAND: [number, number] = [RUT_CENTRE + RUT_HALF, SHOULDER - 0.35];
/* ======================================================================
 * The river.
 *
 * DESIGN.md has called the third band "Riverside Camp" since v0.3 and the
 * riverside palette's own comment has said "a bank of verticals at the
 * roadside says water is near without a drop of it having to be drawn". That
 * was a defensible dodge in 2D and it is not one here: a human watched the 3D
 * game and the first thing they said was that the riverside has no river, and
 * v0.8 item 4 makes it scope.
 *
 * Four decisions, and the first is the one everything else follows from.
 *
 * **The river is a ribbon in road space, like the terrain.** Its centreline is
 * a lateral offset from the road's own, so it meanders because the road
 * meanders and it can never cross the lane by accident — the clearance is
 * arithmetic rather than something a noise field has to be trusted not to
 * violate. It crosses once, on purpose, under a bridge (`bridge.ts`). It also means the whole thing streams with the chunk system for
 * free and needs no second spatial structure.
 *
 * **The water is level and the ground is carved to meet it**, not the other
 * way round. The surface height at `s` is the terrain along the river's own
 * course *averaged over ~100 m*, which throws away `core/road`'s two bump
 * octaves (52 m and 31 m) and leaves only the landform — so the surface drifts
 * with the valley over hundreds of metres and is flat across the channel and
 * over any one frame, which is what "level" has to mean for a river that runs
 * downhill. The channel is then cut *relative to that surface*: a flat bed a
 * fixed depth below it, banks rising to a crest a fixed freeboard above it,
 * and a skirt blending the crest back into whatever the untouched ground was
 * doing. Cutting relative to the water rather than relative to the ground is
 * what guarantees the water is never left floating over a hollow the noise
 * happened to put beside it.
 *
 * **The carve is applied to the drawn mesh, not to `terrainHeight`.** That is
 * the same division of labour the wheel rut already uses and for the same
 * reason: `core/road`'s height field stays the one authority on where the
 * ground is, so the bard's footing, the camera and every prop keep agreeing
 * with each other. Anything that has to stand *in* the channel asks for the
 * carved height explicitly, exactly as anything standing in the rut asks
 * `roadSurfaceHeight`.
 *
 * **The terrain ribbon grows columns where the river is.** The lateral sample
 * curve puts vertices at 12.5, 14.2, 18.6, 25.1 and 33.6 m — four to six
 * metres apart across exactly the band a river lives in, which would describe
 * an eighteen-metre channel with three vertices and render it as a coarse V.
 * So each row inserts a fixed set of columns positioned from the river's own
 * profile at that `s`. They are inserted at *every* `s`, river or no river,
 * because the count has to be constant for the index buffer and because a
 * layout that is a pure function of `s` is what keeps two chunks agreeing on
 * the row they share.
 * ====================================================================== */

/** Half-width of open water, before the per-course variation below. */
const RIVER_HALF_M = 5.6;
const RIVER_HALF_VARY_M = 1.4;
const RIVER_WIDTH_WAVELENGTH_M = 137;
/** Water's edge to the top of the bank. */
const RIVER_BANK_M = 4.4;
/** Top of the bank to where the ground is untouched again. */
const RIVER_SKIRT_M = 4.2;
/** Water surface to the bed. */
const RIVER_DEPTH_M = 1.45;
/*
 * Water surface to the crest of the bank, and how far the surface sits below
 * the ground's own local average.
 *
 * Both are small, and the reason is sightlines rather than hydrology. The
 * camera's eye is about 2.2 m above the water and the crest of the near bank
 * is thirteen metres away, so a crest standing 0.6 m proud of the surface hides
 * the first three metres of water from anyone walking the road — and since the
 * near water is the only part of it with any size in the frame, a bank that
 * tall costs most of what the river is for. At 0.35 the sightline clears the
 * crest within a metre of the waterline. The exposed bank is still a real bank
 * (the bed is 1.45 m below the surface, so it is 1.8 m from bed to crest over
 * 4.4 m of slope) and the silt band painted on it is what actually carries the
 * edge; what has gone is only the part of it that was standing in the way.
 */
const RIVER_FREEBOARD_M = 0.35;
const RIVER_SURFACE_DROP_M = 0.16;
/**
 * Untouched ground between the outside of the river's skirt and the road.
 *
 * This is the constant that makes "never across the walking lane" a proof
 * rather than a hope: the course is clamped so that `|u|` is at least
 * `half + bank + skirt + this`, and the carve is exactly zero beyond
 * `half + bank + skirt`. The road corridor's own falloff ends at 11.5 m, so
 * at this clearance the two shapings never even touch.
 */
const RIVER_ROAD_CLEARANCE_M = 6.2;
/** And from a house's middle: its far corner is 3.9 m out at its largest. */
const RIVER_HOUSE_CLEARANCE_M = 4.6;
/*
 * How far off the road the channel runs, and how far that wanders.
 *
 * The meander amplitude is more than half the base on purpose, and it is what
 * turns a canal into a river. A watercourse held at a constant offset is
 * always in the same place in the frame — and because the camera looks *down*
 * the road, that place is a thin sliver near the vanishing point whatever
 * distance is chosen: at this field of view the frame is only 0.68 metres wide
 * per metre of depth, so anything parallel to the lane enters the picture at
 * about `1.5 * offset` metres ahead and is already foreshortened when it does.
 *
 * Swinging the offset instead gives the walk a rhythm — the road meets the
 * water every couple of hundred metres, runs beside it, and drifts away —
 * and it is the near passages that make the river read, because they are the
 * only frames where it is close enough to have a bank with size in it. For
 * today's road the course sits at 21.5 m at its nearest tenth, 27 m in the
 * middle and 32 m at its furthest.
 */
const RIVER_COURSE_M = 24;
const RIVER_MEANDER_M = 12;
/*
 * 240 m, not the 190 first tried, and the wavelength turned out to matter more
 * than the amplitude.
 *
 * At 190 the course moved about ten metres across a single sixty-metre chunk,
 * which is a bend tighter than the road's own — so in a walking frame the far
 * shore swung out of the picture within one chunk and what the eye read was a
 * bay, or a pond, rather than a watercourse running somewhere. Stretched out,
 * the same amplitude drifts about a metre every twenty, the two banks stay
 * roughly parallel across everything one frame can see, and the near passages
 * still arrive — just as a long approach rather than as a kink.
 */
const RIVER_MEANDER_WAVELENGTH_M = 240;
/**
 * How long the river takes to arrive and leave at a band boundary.
 *
 * A river that stops dead at a band edge is a wall of water; one that fades
 * over 55 m shallows out, narrows and is gone, which is what a watercourse
 * leaving the road looks like. The fade scales the whole carve, so the bed
 * rises toward the surface as it goes and the open water closes from both
 * banks — no term has to be special-cased for it.
 */
const RIVER_FADE_M = 55;
/** Half its bed where it goes under the lane: a small bridge is enough for it. */
const RIVER_UNDER_HALF_M = 3.2;
/** How sharply it swings across. Less is squarer to the lane, and a tighter bend. */
const RIVER_SWING_M = 15;
/** Along-course span averaged for the water's level. See the note above. */
const RIVER_LEVEL_SPAN_M = 96;

/**
 * The river's cross-section at one point along the road, as everything the
 * ground, the water and the reeds all have to agree about.
 */
interface RiverProfile {
  /** Signed lateral offset of the channel's centreline from the road's. */
  u: number;
  /** How fast `u` changes along the road: steep where the river goes under the lane. */
  slant: number;
  /** Metres from the channel per metre across the road: 1 beside it, less where it slants. */
  square: number;
  /** 1 where the lane's own ground is kept up to the bridge's ends, 0 away from it. */
  lane: number;
  /** Half-width of the flat bed. */
  half: number;
  /** 0 where there is no river; ramps at band boundaries. */
  strength: number;
  /** How far the carve reaches from the centreline (`riverDistance`). Zero effect beyond it. */
  reach: number;
  surfaceY: number;
  bedY: number;
  crestY: number;
}

/** Lateral columns the terrain ribbon grows around the channel, per side. */
const RIVER_COLUMN_STOPS = 9;
/** Columns across the water's own strip. */
const RIVER_SURFACE_COLS = 7;
/** How far a point `u` across the road is from the middle of the channel. */
function riverDistance(profile: RiverProfile, u: number): number {
  return Math.abs(u - profile.u) * profile.square;
}

/** Under a bridge the lane's bank is steep, square to the lane, and whole again by the last plank. */
const BRIDGE_BANK_M: [number, number] = [1.5, 3.6];

/**
 * The ground's height inside the river's cross-section.
 *
 * `natural` is what `terrainHeight` said; `u` is across the road. Both blends are smoothsteps meeting with zero slope,
 * for the reason this file has learned three times over: a corner in a height
 * field sampled at vertices comes back as a crease no amount of tuning
 * removes.
 */
function riverShape(profile: RiverProfile, u: number, natural: number): number {
  const d = riverDistance(profile, u);
  if (profile.strength <= 0 || d >= profile.reach) return natural;
  const bankOuter = profile.half + RIVER_BANK_M;
  let shaped: number;
  if (d <= profile.half) shaped = profile.bedY;
  else if (d >= bankOuter) shaped = profile.crestY;
  else {
    shaped =
      profile.bedY +
      (profile.crestY - profile.bedY) * smoothstep(profile.half, bankOuter, d);
  }
  let weight = d <= bankOuter ? 1 : 1 - smoothstep(bankOuter, profile.reach, d);
  if (profile.lane > 0) {
    const inLane = profile.lane * (1 - smoothstep(BRIDGE_HALF_WIDTH_M + 0.3, BRIDGE_HALF_WIDTH_M + 2.6, Math.abs(u)));
    weight *= 1 - inLane * smoothstep(profile.half + BRIDGE_BANK_M[0], profile.half + BRIDGE_BANK_M[1], riverDistance(profile, 0));
  }
  return natural + (shaped - natural) * weight * profile.strength;
}

/**
 * Where the ribbon puts its extra columns, as distances from the channel's
 * centreline. Crowded on the bank, because the bank is the only part of this
 * shape with any curvature in it — the bed is flat and the skirt is nearly so.
 */
/**
 * `ACROSS_OFFSETS` with the river's own columns folded into it, still sorted.
 *
 * Sorted is load-bearing and this file has paid for learning that once
 * already: an unsorted offset list folds two strips of ground back on
 * themselves, and a folded quad has a normal pointing anywhere at all. Both
 * inputs are ascending, so this is a straight merge and cannot produce one.
 */
function mergeRiverColumns(
  profile: RiverProfile,
  distances: readonly number[],
  out: Float64Array,
): void {
  let a = 0;
  let b = 0;
  let n = 0;
  const extra = distances.length * 2 - 1;
  const columnAt = (i: number): number =>
    profile.u + (1 / profile.square) * (i < distances.length - 1 ? -distances[distances.length - 1 - i] : distances[i - distances.length + 1]);
  while (a < ACROSS_SAMPLES || b < extra) {
    if (b >= extra || (a < ACROSS_SAMPLES && ACROSS_OFFSETS[a] <= columnAt(b))) {
      out[n++] = ACROSS_OFFSETS[a++];
    } else {
      out[n++] = columnAt(b++);
    }
  }
}

/**
 * How dry the meadow's own drift says this patch of ground is, 0..1.
 *
 * The two sines are `buildTerrain`'s `broad`, verbatim and deliberately so:
 * that expression decides how far the ground is mixed toward its pale tone,
 * so it already *is* the map of where the field is bleached and where it is
 * deep. Reading it here rather than rolling a second field is the whole
 * point — the cover thins on exactly the ground the eye can see is thin.
 *
 * Kept as a free function beside the profile helpers rather than a method
 * because it is arithmetic on a world position and nothing else.
 */
function meadowDryness(x: number, z: number): number {
  const broad =
    0.3 + 0.22 * Math.sin(x * 0.038 + z * 0.027 + 2.1) + 0.15 * Math.sin(x * 0.071 - z * 0.059 + 4.7);
  return smoothstep(0.28, 0.62, broad);
}

function riverColumnDistances(profile: RiverProfile, out: number[]): void {
  const h = profile.half;
  const b = RIVER_BANK_M;
  out.length = 0;
  out.push(0, h * 0.6, h, h + b * 0.3, h + b * 0.6, h + b * 0.85, h + b, h + b + RIVER_SKIRT_M * 0.45, profile.reach);
}

interface ScatterKind {
  key: string;
  /**
   * The shapes this kind draws from. More than one entry costs one draw call
   * per shape per chunk and buys the difference between a meadow and a
   * stamp: a field built from a single tuft repeated to the horizon reads as
   * a texture of identical shark fins, which is exactly what this one did.
   */
  geometry: (variant: number) => BufferGeometry;
  /** How many distinct shapes `geometry` can build. */
  variants?: number;
  /**
   * Average number of instances per clump, or 0 for an even spread.
   *
   * Plants do not distribute themselves by rejection sampling. An even
   * spread is the other half of why the meadow read as wallpaper — every
   * tuft the same distance from its neighbours is a pattern, and the eye
   * finds patterns instantly. Clumps of a few leave bare ground between
   * them, and bare ground is what makes the clumps read as plants.
   */
  clump?: number;
  /**
   * How far a clump's members spread from its centre, metres.
   *
   * Defaults to `0.55 + clump * 0.22`, which grows with the member count —
   * and that default is backwards for anything meant to read as a *patch*.
   * Seven tufts over two metres is still an even scatter; it is an even
   * scatter of seven. Seven over three quarters of a metre is a clump of
   * grass, and the difference between the two is the whole of what a critique
   * meant by "clump tufts rather than scatter them evenly". The default is
   * kept because the kinds that use it — ferns, flowers, roadside stones —
   * are things that genuinely do stand a metre or two apart.
   */
  clumpRadius?: number;
  /** Instances per square metre at density 1. */
  perSquareMetre: number;
  /** Which palette density multiplier applies. */
  densityKey: keyof BiomePalette['density'];
  /** How far either side of the road this kind is scattered. */
  spread: number;
  /** Minimum distance from the road centreline. */
  clearance: number;
  /**
   * Allowed bands of `|u|`, when the kind lives somewhere more complicated
   * than "everything past a clearance".
   *
   * Only the carriageway kinds need this, and they need it badly: their
   * ground is two thin strips with a wheel rut between them, and a single
   * `clearance..spread` range cannot describe a hole in the middle. A clump
   * picks one band and stays inside it, so a tuft that was placed on the
   * crown can never wander into the rut.
   *
   * Defaults to the single band `clearance..spread`, which is what every
   * other kind means.
   */
  zones?: Array<[number, number]>;
  /**
   * Place this kind relative to the *river's* centreline rather than the
   * road's, as a band measured from the edge of the open water in multiples
   * of `RIVER_BANK_M`.
   *
   * A waterline is the one place in this world where the vegetation has a
   * reason to crowd, and it is what makes a river read as a river rather than
   * as a blue stripe: reeds standing in the shallows, then a thick fringe up
   * the bank, then the ordinary meadow. `[0.4, 1.2]` therefore straddles the
   * waterline — the ground crosses the surface at about 0.6 of the bank — so
   * some of the clump is in the water and some is out of it, which is exactly
   * where reeds grow.
   *
   * A kind with this set is skipped entirely wherever the river's strength is
   * low, so it costs nothing in the two bands that have no water.
   */
  riverBand?: [number, number];
  /**
   * How hard this kind thins out where the ground itself is dry, 0..1.
   *
   * The meadow's own colour drift — the pair of ~170 m sines `buildTerrain`
   * uses to mix between the two grass tones — is a lushness field that was
   * being ignored by everything that grows on it, so the cover was uniform
   * over ground that visibly was not. A critique put it bluntly: the tufts
   * read as litter scattered on a lawn, because litter is what an even
   * scatter *is*. Thinning whole clumps (not individual plants) against the
   * same field the ground is painted from is what gives the eye somewhere to
   * rest — bare pale ground where the ground is pale, thick cover where it is
   * deep — and it costs two sines per clump.
   */
  thin?: number;
  /**
   * Exponent on the lateral placement. 1 is uniform across the band; above
   * 1 crowds the kind against its clearance, which is how a hedgerow ends
   * up following the road instead of speckling the field.
   */
  edgeBias?: number;
  /**
   * Lay this kind along the ground rather than standing it upright.
   *
   * For the flat-bottomed things only. A tree, a tuft and a fern grow
   * vertically whatever the hillside does — that is what "grows" means — but
   * a fallen trunk and a bedded boulder take the slope they are lying on,
   * and until this existed every one of them was placed with its own up
   * pointing at the sky and one end left in the air.
   *
   * The arithmetic that made it worth doing, measured against the ground the
   * road corridor actually produces since its falloff came in from 18 m to
   * 7 m: at 7 to 9 m off the centreline — which is where `VERGE.log` puts
   * the first logs — the tilt is 8 degrees at the median and 19 at the 95th
   * percentile, against 1.5 degrees on the flat inside the corridor. A log
   * is 2.2 to 3.8 m long before its 0.8-1.4 scale and 0.19-0.28 m in radius,
   * so a median bank lifts one end 0.33 m clear of the ground and a bad one
   * 0.78 m: two-thirds of a diameter and a diameter and a half. That is a
   * floating log, and it is not something the eye forgives.
   */
  bedded?: boolean;
  scale: [number, number];
  /** Only drawn on chunks within this many metres of the bard. */
  lodRange: number;
  /**
   * Built as small patches (`patchAt`) instead of one mesh a variant for the whole chunk, so
   * that what stands behind the camera or beside a narrow phone is not drawn (run 564).
   * Needs four variants: a patch holds two of them, and its neighbours the other two.
   */
  patched?: boolean;
  castShadow: boolean;
  material: 'foliage' | 'bush' | 'solid';
  colorOf?: (palette: BiomePalette, rand: Rand) => number;
}

/** How far what grows on a wood's floor is drawn toward the sun lying there. */
const POOL_SHARE = 0.5;

/** A low plant's colour, warmed where the ground it stands on is lit in pools (M168). */
export function inPools(p: BiomePalette, color: number): number {
  return p.sunlitGrowth === undefined ? color : mixColor(color, p.sunlitGrowth, POOL_SHARE);
}

/** A tuft for each of this much of a view's wall. */
const FOOT_GRASS_EVERY_M = 0.2;
/** Seeds for the four grass silhouettes and the four ferns. Arbitrary primes. */
const GRASS_SEEDS = [7, 11, 19, 23];
const FERN_SEEDS = [9, 13, 29, 37];
export const PEBBLE_SEEDS = [41, 53, 67];
/*
 * Shrubs and rocks get silhouettes of their own (task 149, run 91). Grass
 * and ferns have had four variants each since the meadow work, but the two
 * LARGE scatter masses — the ones a frame's mid-band is actually built
 * from — were single seeds stamped hundreds of times, and wave 11 read it
 * plainly: "the same low ovoid bush lump at varying scale... visibly the
 * identical polyhedron duplicated". Density, albedo and scale ranges are
 * untouched (the shrub's dark mass is load-bearing for the noon gate);
 * only the SHAPE now varies.
 */
export const SHRUB_SEEDS = [23, 31, 43, 59];
export const ROCK_SEEDS = [17, 47, 61];
/** The fallen log's one seed. */
export const LOG_SEED = 29;
/** How far the log's geometry reaches along its own x, m. */
const logLength = (): number => {
  const log = cachedGeometry('log', () => fallenLogGeometry(LOG_SEED));
  if (!log.boundingBox) log.computeBoundingBox();
  return log.boundingBox!.max.x;
};

export const SCATTER_KINDS: ScatterKind[] = [
  /**
   * Grass surviving on the road: the crown between the ruts, and the lip at
   * the outer edge of the packed surface.
   *
   * Small — a third to two thirds of the meadow tuft's size, so ankle-high
   * becomes a few centimetres. It is not a lawn breaking through, it is the
   * stuff that gets trodden back down every few days, and at that scale it
   * reads as texture on the road rather than as the road being reclaimed.
   *
   * The arithmetic, because this is the surface nearest the camera and the
   * easiest place in the world to waste a phone's budget: the two bands are
   * about 0.72 m wide per side, so 60 m of chunk offers 86 m² and 2.2 per
   * square metre is under 200 instances of a fifteen-triangle tuft. Five
   * chunks carry it, which is 14 000 triangles — against the 300 000 the
   * meadow grass alone already spends on the three chunks nearest the bard.
   */
  {
    key: 'roadgrass',
    geometry: (v) => cachedGeometry(`grass:${v}`, () => grassTuftGeometry(GRASS_SEEDS[v])),
    variants: 4,
    clump: 3,
    perSquareMetre: 2.6,
    densityKey: 'road',
    zones: [CROWN_BAND, EDGE_BAND],
    clearance: CROWN_BAND[0],
    spread: EDGE_BAND[1],
    scale: [0.32, 0.6],
    lodRange: CHUNK_LENGTH * 2.6,
    castShadow: false,
    material: 'foliage',
    // Drier and paler than the meadow it borders. Road grass lives on
    // packed earth in full sun with cart wheels either side of it; drawn
    // from the same greens as the field, it read as a strip of lawn laid
    // down the middle of the track.
    colorOf: (p, rand) =>
      mixColor(mixColor(p.grass, p.grassVariant, 0.4 + rand() * 0.6), p.grassDry, 0.2 + rand() * 0.3),
  },
  /**
   * Loose stone, on the crown and spilling onto the shoulder.
   *
   * The one kind here whose job is *value* rather than shape: a scatter of
   * small hard lumps is the only thing that gives a low sun something to
   * break on, and without it the carriageway is a gradient however many
   * tones are painted into it.
   */
  {
    key: 'roadstone',
    geometry: (v) => cachedGeometry(`pebble:${v}`, () => pebbleGeometry(PEBBLE_SEEDS[v])),
    variants: 3,
    // 0.5 → 0.34 (task 149, run 91): four waves running have read the
    // road's stone scatter as "litter-like pebble decals". A third fewer
    // keeps the travelled-texture read (the ruts and the along-road tone
    // drift carry the structure now) and stops the near frame's largest
    // surface being speckled with marks.
    perSquareMetre: 0.34,
    densityKey: 'road',
    zones: [[FOOTFALL_HALF, RUT_CENTRE - RUT_HALF], STONE_BAND],
    clearance: FOOTFALL_HALF,
    spread: STONE_BAND[1],
    scale: [0.55, 1.25],
    lodRange: CHUNK_LENGTH * 2.6,
    castShadow: false,
    // Not `solid`: its flat shading takes no notice of the stones' own normals (M171, run 595).
    material: 'foliage',
    // Pulled well toward the road's own earth. Drawn nearer the field's
    // boulder grey the stones came out lighter than the track they lie on,
    // and a handful of them at the bard's feet read as spilled chalk. Then
    // toward the dry grass: a stone's near side is its shaded one, and at the
    // road's own value a scatter was black crumbs on it (run 593).
    colorOf: (p, rand) => mixColor(mixColor(p.rock, p.road, 0.4 + rand() * 0.45), p.grassDry, 0.4),
  },
  {
    key: 'grass',
    // Four seeds, four silhouettes. The seeds are arbitrary primes; what
    // matters is only that they differ.
    geometry: (v) => cachedGeometry(`grass:${v}`, () => grassTuftGeometry(GRASS_SEEDS[v])),
    variants: 4,
    // Seven, not four, and the count per square metre is unchanged — so this
    // is a redistribution rather than more grass. Bigger clumps at the same
    // total means fewer patches with more in each, which is the whole shape
    // of the fix: an even scatter of small clumps is still an even scatter,
    // and the eye reads evenness as texture rather than as plants. What makes
    // a meadow read is the *bare ground between the patches*.
    clump: 7,
    clumpRadius: 0.8,
    // Was 1.15, which had been doubled once to stop the meadow reading as
    // "a scattering of individual plants on bare earth". It fixed that and
    // overshot into the opposite failure: unbroken cover from the verge to the
    // treeline, which is what every critique since has called litter. The
    // count comes down about a tenth and the clumping above concentrates what
    // is left, so the same ground carries fewer, denser, more obviously
    // plant-shaped patches with bare field between them. Not further: 0.92 was
    // tried and the phone-portrait framing — which is almost all foreground and
    // is the pose the mobile pillar is judged on — came back with a bare verge
    // beside a bare road, which trades one empty frame for another.
    perSquareMetre: 1.05,
    densityKey: 'grass',
    thin: 0.72,
    // Reaches much further than it needs to be dense at. A tight spread was
    // cheaper but drew a hard circle of green around the road with bare
    // ground outside it — which, in a view that spends half its time
    // looking sideways across a field, is worse than sparse grass
    // everywhere. The bias does the real work: about a third of the
    // instances land in the first five metres of verge, and the rest thin
    // out to nothing rather than stopping at a line.
    spread: 48,
    clearance: VERGE.grass,
    edgeBias: 1.9,
    scale: [0.8, 1.25],
    // This LOD is quantised to whole chunks — the test is
    // `|chunk - centre| * CHUNK_LENGTH > lodRange` — so any value from 60 to
    // 119 means exactly the same thing: the chunk the bard is in and the one
    // either side. It was briefly set to 55 to thin the far field and that
    // dropped it to the centre chunk *alone*, which took all the grass out of
    // the foreground whenever the bard stood near a chunk boundary. Stated as
    // a multiple of the chunk length so the relationship survives a change to
    // either number.
    lodRange: CHUNK_LENGTH * 1.6,
    patched: true,
    castShadow: false,
    material: 'foliage',
    /*
     * Drawn from the same two greens the ground drifts between, pulled a
     * little way toward the deep tone. Mixing in the dry tone as well turned
     * every tuft into straw standing on green, so the meadow read as stubble
     * in a mown field.
     *
     * **The pull toward the shade was 0.2 to 0.65 and it was too much.** The
     * argument for it was real and is recorded here because it is still half
     * true: this scatter exists only inside `lodRange`, so it is almost
     * exactly the near and middle ground of every frame, which makes it the
     * one surface that can carry the picture's darks without touching the
     * treeline. What that reasoning missed is that a *foreground* and a
     * *scatter of individual objects* are not the same thing. Ground carrying
     * the darks is a field with shadow in it. Twenty thousand separate objects
     * each carrying the darks is twenty thousand dark marks on a light ground,
     * and every critique of the frames said the same word for it: litter. At
     * night, against the fire, they went further and called them black spikes.
     *
     * Measured against village's own palette the old range put a tuft at
     * 0.55 to 0.85 of the grass it stands in — up to a full stop below the
     * ground, per object, at the scale of a hand. The range is now 0.06 to
     * 0.32, which is 0.78 to 0.96 of the ground: still darker, still enough
     * to read as a plant on a surface, and inside the ground's own value
     * neighbourhood rather than a separate tier of marks laid over it. This
     * is the same argument `skywardNormals` makes about the *lighting* of a
     * blade, applied to its albedo, and the two have to agree or one undoes
     * the other.
     */
    colorOf: (p, rand) =>
      inPools(p, mixColor(
        mixColor(p.grass, p.grassVariant, rand() * 0.45),
        p.grassShade,
        0.06 + rand() * 0.26,
      )),
  },
  {
    key: 'fern',
    geometry: (v) => cachedGeometry(`fern:${v}`, () => fernGeometry(FERN_SEEDS[v])),
    variants: 4,
    clump: 3,
    perSquareMetre: 0.1,
    densityKey: 'fern',
    spread: 30,
    clearance: VERGE.fern,
    // Tightened hard. At 1.7 a fern frond was nearly two metres of flat
    // pale triangle lying on the ground; the forest floor was carpeted in
    // what looked like broken glass.
    scale: [0.7, 1.05],
    lodRange: 85,
    castShadow: false,
    material: 'foliage',
    // Between the trees and the meadow. Toward `grassShade`, a near-black, it was litter on
    // bright grass (M129, run 559): darks belong to big shapes.
    colorOf: (p, rand) => inPools(p, mixColor(p.canopyVariant, p.grass, 0.25 + rand() * 0.3)),
  },
  {
    key: 'flower',
    geometry: () => cachedGeometry('flower', () => flowerGeometry(13)),
    /*
     * 7 over 0.8 m, up from 3 over 0.55 (166's noon-accent piece, run
     * 112). The colour script's village-noon section says the hour's
     * colour "must come from its accents (roofs, flowers, painted
     * doors)" — and the noon-village frame showed why it wasn't: a
     * 3-flower clump is a speck at postcard distance, so both accent
     * hues were on screen and inaudible. Same instance density, so this
     * is the grass entry's own argument — a redistribution rather than
     * more flowers: fewer clump centres, each a genuine PATCH of
     * terracotta or periwinkle, which is the reference's flower-drift
     * read (colour events, not confetti). The land key never touches
     * them at any hour — accents are anti-family by construction.
     */
    clump: 7,
    clumpRadius: 0.8,
    perSquareMetre: 0.12,
    densityKey: 'flower',
    spread: 20,
    clearance: VERGE.flower,
    edgeBias: 1.4,
    scale: [0.85, 1.5],
    lodRange: 60,
    castShadow: false,
    material: 'foliage',
    colorOf: (p, rand) => (rand() < 0.55 ? p.accent : p.accentAlt),
  },
  {
    key: 'reed',
    geometry: () => cachedGeometry('reed', () => reedClumpGeometry(21)),
    perSquareMetre: 0.04,
    densityKey: 'reed',
    spread: 22,
    clearance: VERGE.reed,
    // Reeds crowd the roadside because that is where the ditch is.
    edgeBias: 2.1,
    scale: [0.7, 1.0],
    lodRange: 110,
    castShadow: false,
    material: 'foliage',
    // Deep and blue-green, borrowed from the canopy rather than from the
    // meadow. Mixed toward the pale ground tones they came out as straw,
    // and a field of straw verticals reads as a wheat crop rather than as
    // a wet bank — the one thing the reeds exist to say.
    // Lifted by the grass, not the pale ground: `grassShade` alone is near black (run 559).
    colorOf: (p, rand) => mixColor(p.canopyVariant, p.grass, 0.15 + rand() * 0.35),
  },
  /**
   * Reeds standing in the shallows and up the first metre of bank.
   *
   * Its own kind rather than a wider band on `reed`, because the two are
   * describing different things: `reed` above says "there is a ditch beside
   * this road", which is true in the riverside band whether or not the river
   * is in frame, while this one is the river's own fringe and is placed from
   * the channel's profile. It is also much denser — a waterline is the one
   * edge in this world that vegetation genuinely crowds, and the thickening
   * is most of what stops a river reading as a painted stripe.
   */
  {
    key: 'bankreed',
    geometry: () => cachedGeometry('reed', () => reedClumpGeometry(21)),
    clump: 5,
    clumpRadius: 0.85,
    perSquareMetre: 0.55,
    densityKey: 'reed',
    riverBand: [0.4, 1.2],
    spread: 0,
    clearance: 0,
    lodRange: 150,
    scale: [0.75, 1.15],
    castShadow: false,
    material: 'foliage',
    colorOf: (p, rand) => mixColor(p.canopyVariant, p.grass, 0.1 + rand() * 0.35),
  },
  /** The thick grass above the reeds, from the bank's shoulder outward. */
  {
    key: 'bankgrass',
    geometry: (v) => cachedGeometry(`grass:${v}`, () => grassTuftGeometry(GRASS_SEEDS[v])),
    variants: 4,
    clump: 6,
    clumpRadius: 0.85,
    perSquareMetre: 1.5,
    densityKey: 'grass',
    riverBand: [0.75, 2.0],
    spread: 0,
    clearance: 0,
    lodRange: CHUNK_LENGTH * 1.6,
    scale: [0.9, 1.4],
    castShadow: false,
    material: 'foliage',
    colorOf: (p, rand) =>
      mixColor(mixColor(p.grass, p.grassVariant, rand() * 0.45), p.grassShade, 0.1 + rand() * 0.3),
  },
  {
    key: 'shrub',
    geometry: (v) => cachedGeometry(`shrub:${v}`, () => shrubGeometry(SHRUB_SEEDS[v])),
    variants: 4,
    perSquareMetre: 0.024,
    densityKey: 'shrub',
    spread: 46,
    clearance: VERGE.shrub,
    // Enough bias to follow the lane like a hedgerow, not so much that the
    // bushes queue up into an unbroken wall with the country hidden behind
    // it. 2.4 was a wall.
    edgeBias: 1.7,
    scale: [0.85, 1.5],
    lodRange: 120,
    castShadow: true,
    material: 'bush',
    /*
     * Well on the way from the trees to the meadow. A canopy colour is chosen
     * against the sky; a bush is seen against bright grass, where it was a hole.
     * It was held dark for years because a flat midday field needs a few big
     * darks (`frame-quality.mjs`, noon). It still has them: they are the side of
     * each bush away from the sun and the gaps between its leaves (M137, run 567).
     */
    colorOf: (p, rand) =>
      mixColor(mixColor(p.canopy, p.canopyVariant, 0.25 + rand() * 0.75), p.grass, 0.65 + rand() * 0.2),
  },
  {
    key: 'log',
    geometry: () => cachedGeometry('log', () => fallenLogGeometry(LOG_SEED)),
    perSquareMetre: 0.006,
    densityKey: 'log',
    spread: 44,
    clearance: VERGE.log,
    bedded: true,
    scale: [0.8, 1.4],
    lodRange: 120,
    castShadow: true,
    material: 'solid',
    colorOf: (p, rand) => mixColor(p.trunk, p.rock, 0.15 + rand() * 0.35),
  },
  {
    key: 'rock',
    geometry: (v) => cachedGeometry(`rock:${v}`, () => rockGeometry(ROCK_SEEDS[v])),
    variants: 3,
    perSquareMetre: 0.009,
    densityKey: 'rock',
    spread: 70,
    clearance: VERGE.rock,
    // A boulder taller than the bard is a landmark, not scatter, and three
    // of them per chunk turned every field into a quarry.
    bedded: true,
    scale: [0.45, 1.25],
    lodRange: 150,
    castShadow: true,
    material: 'solid',
    colorOf: (p, rand) => mixColor(p.rock, p.grassShade, rand() * 0.18),
  },
];

export const TREE_KINDS = ['conifer', 'broadleaf', 'willow'] as const;
/** Distinct base shapes per species. Four is enough to stop a wood repeating. */
export const TREE_VARIANTS = 4;
/** The geometry seed of one (species, variant) base shape. */
export function treeSeed(kind: string, variant: number): number {
  return 1000 + variant * 37 + TREE_KINDS.indexOf(kind as never) * 911;
}

/**
 * Landmarks: the one thing in the world placed for the walk.
 *
 * Everything else here is scattered — it is where it is because the ground
 * under it said so. A landmark is chosen instead, from the road's own seed,
 * so that every player walking today's road passes the same chapel on the
 * same hill; and it is placed on a ridge, because a landmark not silhouetted
 * against sky is just another prop on a plain and gives the walk nothing to
 * be going toward.
 *
 * Roughly one every three hundred metres, which on a 570–720 m road is
 * two in a leg. More often and they stop being events; less often
 * and most of the walk has an empty skyline, which is what it had before.
 */
const LANDMARK_SPACING_M = 300;
/**
 * How far off the road a landmark may stand.
 *
 * The near limit keeps it out of the bard's own frame — at thirty metres a
 * chapel is beside him rather than ahead of him, and the point of the thing
 * is to be somewhere he has not got to yet.
 *
 * The far limit is about the field of view, not the fog. The camera sees 34
 * degrees either side of the road; something a hundred metres out to the
 * side has already left the frame by the time the bard is a hundred metres
 * short of it, so it is only ever glimpsed at extreme range and then gone.
 * Sixty-eight metres holds a landmark in shot for the whole approach, which
 * is the entire point of putting one there.
 */
const LANDMARK_NEAR_M = 34;
const LANDMARK_FAR_M = 60;
/** Where the sight-line test stands: far enough back to be the first sight of it. */
const LANDMARK_APPROACH_M = 220;
/**
 * Where the camera is actually pointing, relative to the lane.
 *
 * It tracks the rig, and it is the single most surprising number in this
 * file: the camera's axis sits to the *left* of the road's heading, and does
 * so on every stretch of every road — because `CameraRig` stands the camera
 * to one side of the bard and aims it at a point that leads him, and neither
 * of those flips sign with the bend.
 *
 * The consequence is that the frame is not centred on the lane. Of the
 * thirty-four degrees the camera shows either side of its axis, the road
 * ahead occupies the right-hand part, and the *left* of the picture — the
 * part with nothing in it, which is exactly the complaint a landmark exists
 * to answer — is the country beside the road. So landmarks go on the left,
 * every time. That reads as a rule with no reason behind it right up until
 * you put one on the right and watch it never once appear in a frame.
 *
 * Being a property of the rig, it has to be retuned whenever the rig's
 * walking framing changes — that is the framing the player is in on the
 * approach, and `LANDMARK_APPROACH_M` below is where the test stands. The
 * rig's own arithmetic puts its axis at `-atan(side / (distance + lead))`,
 * which is -0.186 at walking's current 1.2 / 4.0 / 2.4 and was -0.359 at the
 * old side of 2.4.
 *
 * This sits a little to the left of that axis rather than on it, and the
 * reason is worth writing down because the number will not survive being
 * "corrected" to the formula. The search below is coarse — two sides, four
 * metre steps, nine metre steps along — so it does not return the centre of
 * the admitted window, it returns whichever of a handful of candidate hills
 * scores highest inside it. Move the window by a few hundredths and nothing
 * happens; move it far enough to admit or drop a candidate and the landmark
 * jumps across the frame. Measured on shots 03 and 10, anything from -0.24 to
 * -0.33 picks the same sites and puts them on the skyline near the road's
 * convergence; -0.19 picks different ones and pushes them to the left edge.
 * So this is the middle of the plateau, not the answer to a sum.
 *
 * Nothing fails loudly when it drifts out of step — the landmarks simply stop
 * appearing in frames — so it is checked by shooting the approach.
 */
const LANDMARK_VIEW_BIAS = -0.26;
/** How far off that axis a landmark may sit, seen from the approach. */
const LANDMARK_MAX_OFF_AXIS = 0.28;
/** Distinct base shapes per landmark kind. */
export const LANDMARK_VARIANTS = 3;
/** Their shapes' seeds, by variant. Shading for each is stored (`aoTable.test.ts`). */
export const landmarkSeed = (variant: number): number => 400 + variant * 131;

interface Landmark {
  kind: LandmarkKind;
  /** Nominal distance along the road. Decides which chunk builds it. */
  s: number;
  x: number;
  y: number;
  z: number;
  rotation: number;
  scale: number;
  variant: number;
  /** Ground kept clear of trees and shrubs, so the thing keeps its sky. */
  radius: number;
}

/**
 * Ground a landmark has claimed.
 *
 * Shares the shape of `inClearing` but not its list, because the two are
 * asking different questions: a camp clearing appears once, at dusk, and
 * rebuilds the world when it does, whereas a landmark's clearing is a
 * property of the seed and is known before its chunk is ever built.
 */
function insideLandmark(landmarks: Landmark[], x: number, z: number): boolean {
  for (const landmark of landmarks) {
    const dx = x - landmark.x;
    const dz = z - landmark.z;
    if (dx * dx + dz * dz < landmark.radius * landmark.radius) return true;
  }
  return false;
}

/* ======================================================================
 * Wayside sentinels as a guarantee (task 167, hardening task 180's system).
 *
 * Task 180 put one large verge tree per chunk on its own seeded stream so
 * frames crop canopy through their edges the way every reference does. The
 * wave-9 panel still found "four unused edges" on eight of ten frames, and
 * the cause is arithmetic, not taste: 15% of chunks rolled no sentinel at
 * all, an exclusion collision (river, landmark, stop dressing) silently
 * deleted the tree rather than moving it, and a uniform draw across the
 * chunk lets gaps cluster. Three independent leaks in what was meant to be
 * a cadence.
 *
 * So the placement is now a *rule* rather than a probability — "no framing
 * without an anchor" — and it lives in a pure exported function for the
 * same reason `stopDressingSites` does: nothing fails loudly when a
 * placement system leaks, so the guarantee has to be pinned headlessly.
 *
 * The guarantee: every chunk holds at least one sentinel, placed in the
 * chunk's central band, so two consecutive sentinels are never more than
 * ~96 m apart on any road. Exclusions no longer delete it — the site is
 * redrawn (bounded tries) until it stands clear. Each slot draws from its
 * own subseeded stream, so a landmark that crowds out slot 0's first
 * candidate cannot reshuffle slot 1, and neither slot can shift any other
 * chunk's trees.
 *
 * What is deliberately NOT guaranteed: an anchor in the frame at every
 * instant. That would need a tree every ~45 m on the camera's side, which
 * is an avenue — and the sides alternate by parity precisely so the road
 * reads as passing between trees rather than along a hedge. One per chunk
 * bounds the gap; if wave 10 still reads empty edges, the dial is
 * SENTINEL_BAND (narrower band, tighter cadence), not more trees.
 * ====================================================================== */

/**
 * Where in its chunk the guaranteed sentinel may stand, as fractions of
 * CHUNK_LENGTH. The band is what turns "one per chunk" into a cadence: a
 * uniform draw allows 12 m and 108 m gaps in equal measure; this bounds the
 * worst pair at (1 - 0.2 + 0.8) x 60 = 96 m.
 */
const SENTINEL_BAND: [number, number] = [0.2, 0.8];
/**
 * Redraws allowed against the static exclusions before a slot gives up.
 * Twelve, because the guarantee has to survive a *structured* exclusion,
 * not a speck: half a band excluded (a landmark clearing) leaves 1/4096;
 * six tries left 1/64, which the cadence test promptly hit on a fixed
 * seed. The last half of the attempts alternate sides deterministically,
 * so a river drowning one whole verge still finds the opposite one. The
 * cap only exists so a chunk with both verges excluded gives up honestly.
 */
const SENTINEL_TRIES = 12;
/** Chance of a second sentinel, roaming the whole chunk. Task 180's number. */
const SENTINEL_SECOND_CHANCE = 0.3;
/** Chance a slot stands opposite its parity side. Task 180's number. */
const SENTINEL_FLIP_CHANCE = 0.25;
/** Lateral band, metres off the centreline. Task 180's: between the shrub
 * verge and the ordinary tree verge — near enough to cross a frame edge at
 * walk-by, far enough that the road ahead stays clear. */
const SENTINEL_OFFSET_MIN_M = ROAD_HALF_WIDTH + 2.8;
const SENTINEL_OFFSET_SPREAD_M = 1.4;

/** One wayside sentinel, resolved to a place on the road. */
export interface WaysideSentinelSite {
  /** Metres along the road. */
  s: number;
  /** Signed lateral offset from the centreline, metres. */
  u: number;
  x: number;
  z: number;
  /** Seed for the tree's own appearance draws (species, scale, shade). */
  seed: number;
}

/**
 * The sentinels for one chunk.
 *
 * `excluded` is the *static* world only — river water, landmark clearings,
 * stop dressings, everything knowable from the seed — so the returned sites
 * are a property of the day. The camp clearing is dynamic (it appears at
 * dusk and rebuilds the chunk) and is deliberately not consulted here: a
 * sentinel that *moved* on that rebuild would be a tree jumping the road,
 * so the caller drops it at build time instead, the way every tree yields.
 */
export function waysideSentinelSites(
  road: DailyRoad,
  index: number,
  excluded: (s: number, u: number, x: number, z: number) => boolean,
): WaysideSentinelSite[] {
  const s0 = index * CHUNK_LENGTH;
  const baseRand = mulberry32(subSeed(road.seed, `sentinel:${index}`));
  const slots = baseRand() < SENTINEL_SECOND_CHANCE ? 2 : 1;
  const sites: WaysideSentinelSite[] = [];
  for (let i = 0; i < slots; i++) {
    const rand = mulberry32(subSeed(road.seed, `sentinel:${index}:${i}`));
    const parity = (index + i) % 2 === 0 ? 1 : -1;
    // Slot 0 is the guarantee and stays in the band; the second is texture
    // and may roam the whole chunk.
    const [lo, hi] = i === 0 ? SENTINEL_BAND : [0, 1];
    for (let attempt = 0; attempt < SENTINEL_TRIES; attempt++) {
      const s = s0 + (lo + (hi - lo) * rand()) * CHUNK_LENGTH;
      // Early attempts keep the seeded flip (variety); late ones alternate
      // sides outright, so an exclusion that owns one whole verge cannot
      // starve the slot. The flip draw happens either way — see the file's
      // standing rule: stream position must not depend on content.
      const flip = rand() < SENTINEL_FLIP_CHANCE;
      const side =
        attempt < SENTINEL_TRIES / 2
          ? flip
            ? -parity
            : parity
          : attempt % 2 === 0
            ? parity
            : -parity;
      const u = side * (SENTINEL_OFFSET_MIN_M + rand() * SENTINEL_OFFSET_SPREAD_M);
      const sample = sampleRoad(road, s);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      const x = sample.x + nx * u;
      const z = roadZ(sample) + nz * u;
      if (excluded(s, u, x, z)) continue;
      sites.push({ s, u, x, z, seed: subSeed(road.seed, `sentinel-look:${index}:${i}`) });
      break;
    }
  }
  return sites;
}

/**
 * How far in from the end of the ground a walk begins. The camera stands four
 * metres behind the bard, and the ground starts at 0: from there the bottom of
 * a tall screen looked off the edge of the world. Not walked, so not counted.
 */
export const TRAILHEAD_M = 6;
/**
 * The opening picture as the walking camera draws it on a phone held upright
 * (measured, run 491): the eye's height over the road and its distance behind
 * the bard, and how far the top of the frame climbs per metre. The climb is a
 * little under the true 0.164, so a crown keeps some sky over it.
 */
const OPENING_EYE_M = 2.25;
const OPENING_BACK_M = 4;
const OPENING_CLIMB = 0.15;
/** How far from the road's middle the trees reach. */
const TREE_REACH_M = 78;
/** A wood's trees crowd the lane; anywhere else they thin out toward it. */
const WOOD_CROWD = 2.1;
const FIELD_CROWD = 0.62;
/** Either side of a stop a wood stands back, so no trunk is between the eye and whoever is there. */
const WOOD_STOP_MARGIN_M = 12;

/**
 * How far off the road's middle a tree stands, from a draw of 0 to 1 (M64).
 * An upright phone sees ten degrees either side, and the forest's hundred
 * trees a chunk were spread like a field's, mostly past forty metres: it was
 * a meadow with pines on the horizon. The same trees, brought to the roadside.
 */
export function treeOffset(road: DailyRoad, s: number, draw: number): number {
  const wood =
    biomeAt(road, s) === 'forest' && road.stops.every((stop) => Math.abs(s - stop.s) > WOOD_STOP_MARGIN_M);
  return VERGE.tree + Math.pow(draw, wood ? WOOD_CROWD : FIELD_CROWD) * (TREE_REACH_M - VERGE.tree);
}

/** How much of a wood stands over the road, 0 to 1, across the join of two lands (M167). */
export function woodOver(here: string, ahead: string, blend: number): number {
  return (here === 'forest' ? 1 - blend : 0) + (ahead === 'forest' ? blend : 0);
}

/** How far up the road a view is kept open, how wide at the bard, and how fast it widens. */
const VIEW_AHEAD_M = 55;
const VIEW_BEHIND_M = 8;
const VIEW_HALF_M = 6;
const VIEW_WIDENS = 0.2;

/** Is this ground part of what a view looks at (M66)? A crown there hid the birds. */
export function inView(road: DailyRoad, s: number, u: number): boolean {
  return road.stops.some((stop) => {
    const ahead = s - stop.s;
    return (
      stop.kind === 'vista' &&
      ahead > -VIEW_BEHIND_M &&
      ahead < VIEW_AHEAD_M &&
      Math.abs(u) < VIEW_HALF_M + Math.max(0, ahead) * VIEW_WIDENS
    );
  });
}

/** Shrunk past this, a tree is a bush on a stick: leave it out. */
const OPENING_MIN_FIT = 0.5;

/**
 * How much to shrink a tree so that it stands whole in a leg's first picture
 * (M61). The bard waits there for the first note, so it is looked at longest,
 * and a big wayside tree close by showed only the underside of its crown: a
 * brown slab in the sky, on seven days of twelve. Further on the walk carries
 * a crown through the edge in a second or two, which is what sentinels are for.
 *
 * `ahead` is metres in front of the eye, `aside` to either side of it: a tree
 * out past the edge of even a wide frame is nobody's first picture. `rise` is
 * how far the tree's foot is above the road at the trailhead. 1 leaves the tree alone; 0 means it cannot fit.
 */
export function openingTreeFit(ahead: number, aside: number, rise: number, height: number): number {
  if (Math.abs(aside) > Math.max(0, ahead) * 1.1 + 3) return 1;
  const fit = (OPENING_EYE_M + ahead * OPENING_CLIMB - rise) / height;
  return fit >= 1 ? 1 : fit < OPENING_MIN_FIT ? 0 : fit;
}

/**
 * A meeting's settled picture on a phone held upright, from `CameraRig`'s `encounter`: where the eye stands from
 * the bard's halt (metres back, metres aside), how far round from the road it looks, the half-width of
 * the frame at a metre, and how high its top edge is there over the eye.
 */
const MET_EYE_BACK_M = 4.1;
const MET_EYE_ASIDE_M = 3;
const MET_EYE_UP_M = 2.1;
const MET_TURN = -0.78;
const MET_HALF_WIDTH = 0.25;
const MET_TOP = 0.27;
/** Past this a tree cut by the top of the frame still reads as a tree. */
const MET_NEAR_M = 26;

/**
 * Would a tree hang over that picture as a bough with no tree to it (M195, run 614)? `ahead` and `aside` are
 * metres from the halt, along the road's heading and across it; `rise` is its foot over the road there.
 */
export function hangsOverMeeting(ahead: number, aside: number, rise: number, height: number, reach: number): boolean {
  const along = ahead + MET_EYE_BACK_M;
  const across = aside - MET_EYE_ASIDE_M;
  const sin = Math.sin(MET_TURN);
  const cos = Math.cos(MET_TURN);
  const deep = along * cos + across * sin;
  const wide = Math.abs(across * cos - along * sin);
  if (deep < -reach || deep > MET_NEAR_M) return false;
  return wide - reach < Math.max(0, deep + reach) * MET_HALF_WIDTH && rise + height > MET_EYE_UP_M + Math.max(0, deep) * MET_TOP;
}

/** Where whoever is met stands in that picture, or a little nearer: metres from the eye, and how far across at a metre (right is more). */
const MET_STANDS_M = 6;
const MET_LEFT = -0.1;
const MET_RIGHT = 0.18;
/** How far behind them the ground is kept low. Past it a bush is small, and the grass is between. */
const MET_BARE_M = 19;
/** Big enough to read as part of somebody: a grey rock on the grey dog's back, a log through the burner's head. */
const KEPT_FROM_MET = new Set(['rock', 'log', 'shrub', 'reed', 'bankreed']);

/** Would a thing standing here grow out of whoever is met, in that picture (M214, run 628)? As `hangsOverMeeting`. */
export function growsFromMet(ahead: number, aside: number, reach: number): boolean {
  const along = ahead + MET_EYE_BACK_M;
  const across = aside - MET_EYE_ASIDE_M;
  const sin = Math.sin(MET_TURN);
  const cos = Math.cos(MET_TURN);
  const deep = along * cos + across * sin;
  const wide = across * cos - along * sin;
  return deep > MET_STANDS_M && deep < MET_BARE_M && wide + reach > deep * MET_LEFT && wide - reach < deep * MET_RIGHT;
}

/* ======================================================================
 * Large-form scatter anchors (task 190 piece 1, the "scatter lower-left"
 * question from run 136's `tools/scatter-probe.mjs`).
 *
 * Rock, shrub and log are `buildScatter`'s three "big, dark, roadside"
 * kinds — the ones the panel notes call out by name as what a near quadrant
 * needs to read as more than thin ground cover. Unlike trees, none of them
 * carry any cross-side guarantee at all: every clump of every kind draws its
 * own side from an independent `rand() < 0.5` coin flip, with no
 * coordination between kinds or between one side of the road and the other.
 * `scatter-probe.mjs` measured the consequence directly (not inferred from a
 * screenshot): 2 of 8 sampled vista frames showed a screen quadrant with
 * grass/fern/flower but no large form anywhere in it — the exact shape of
 * gap `waysideSentinelSites` exists to close for trees, just never built for
 * these three kinds.
 *
 * What this deliberately does NOT attempt: an anchor guaranteed inside any
 * particular screen quadrant. That would make placement a function of where
 * a camera happens to be pointed, which nothing else in this file does (see
 * `waysideSentinelSites`'s own note above: "stream position must not depend
 * on content") and which would invert this game's generation order — the
 * road is a property of the day's seed, generated long before anyone points
 * a camera at any metre of it. A camera-aware placement rule would be a
 * first, and not a small one.
 *
 * What it guarantees instead is exactly the shape the tree fix already
 * uses, because that shape is what "camera-agnostic, but still a real
 * cadence" looks like in this codebase: one large-form anchor per chunk,
 * alternating sides by parity, sitting inside a fixed near-road band. That
 * does not promise every frame shows one on both sides — the tree guarantee
 * doesn't either, by the same design choice ("an avenue... reads as passing
 * along a hedge") — but it removes the root cause found above: a whole side
 * going without a single large form anywhere nearby, for chunk after chunk,
 * purely because three independent coin flips happened to agree.
 *
 * The near band sits just past the sentinel band and is chosen to be legal
 * ground for all three kinds at once (rock's clearance starts at 4.1 m,
 * shrub's at 5.3 m, log's at 6.3 m — all comfortably inside [7, 15]), so
 * whichever of the three ends up drawn at a given site never has to fall
 * back to a different band.
 *
 * Piece 2 (task 190) wires this in: `chooseLargeFormAnchor` resolves the
 * site once per chunk — shared by all three `buildScatter` calls, the same
 * way `landmarks` already is — and picks which kind stands there with the
 * same `weightedPick` the tree canopy uses, weighted by the biome's own
 * `density.rock/shrub/log`. A biome that carries no logs at all (village,
 * density 0) can therefore never have its anchor drawn as one, matching
 * `buildScatter`'s own zero-density skip for that kind. The site's static
 * exclusions (river, landmark, dressing) are already baked in by
 * `largeFormAnchorSites` above; the one dynamic exclusion, the campfire
 * clearing, is checked at draw time inside `buildScatter`, exactly the way
 * the tree sentinel's is.
 * ====================================================================== */

/** Same fractional band as the tree guarantee — see `SENTINEL_BAND`. */
const LARGE_FORM_ANCHOR_BAND: [number, number] = [0.2, 0.8];
/** Redraws allowed against the static exclusions before a slot gives up. */
const LARGE_FORM_ANCHOR_TRIES = 12;
/** Chance a slot stands opposite its parity side. Mirrors `SENTINEL_FLIP_CHANCE`. */
const LARGE_FORM_ANCHOR_FLIP_CHANCE = 0.25;
/**
 * Lateral band, metres off the centreline. Starts past the sentinel band
 * (5.9 m at its widest) so an anchor never stands shoulder-to-shoulder with
 * a tree, and stays under every large-form kind's own clearance-to-spread
 * range (see the section comment above).
 */
const LARGE_FORM_ANCHOR_OFFSET_MIN_M = ROAD_HALF_WIDTH + 5.3;
const LARGE_FORM_ANCHOR_OFFSET_SPREAD_M = 8;

/** One guaranteed large-form scatter anchor, resolved to a place on the road. */
export interface LargeFormAnchorSite {
  /** Metres along the road. */
  s: number;
  /** Signed lateral offset from the centreline, metres. */
  u: number;
  x: number;
  z: number;
  /** Seed for a future piece's kind choice (rock/shrub/log) and that kind's own appearance draws. */
  seed: number;
}

/**
 * The guaranteed large-form scatter anchor for one chunk — see the section
 * comment above for what this does and does not promise.
 *
 * `excluded` is the *static* world only, exactly as `waysideSentinelSites`
 * takes it — river water, landmark clearings, stop dressings, everything
 * knowable from the seed alone.
 */
export function largeFormAnchorSites(
  road: DailyRoad,
  index: number,
  excluded: (s: number, u: number, x: number, z: number) => boolean,
): LargeFormAnchorSite[] {
  const s0 = index * CHUNK_LENGTH;
  const rand = mulberry32(subSeed(road.seed, `large-form-anchor:${index}`));
  const parity = index % 2 === 0 ? 1 : -1;
  const [lo, hi] = LARGE_FORM_ANCHOR_BAND;
  for (let attempt = 0; attempt < LARGE_FORM_ANCHOR_TRIES; attempt++) {
    const s = s0 + (lo + (hi - lo) * rand()) * CHUNK_LENGTH;
    const flip = rand() < LARGE_FORM_ANCHOR_FLIP_CHANCE;
    const side =
      attempt < LARGE_FORM_ANCHOR_TRIES / 2
        ? flip
          ? -parity
          : parity
        : attempt % 2 === 0
          ? parity
          : -parity;
    const u = side * (LARGE_FORM_ANCHOR_OFFSET_MIN_M + rand() * LARGE_FORM_ANCHOR_OFFSET_SPREAD_M);
    const sample = sampleRoad(road, s);
    const nx = Math.cos(sample.heading);
    const nz = -Math.sin(sample.heading);
    const x = sample.x + nx * u;
    const z = roadZ(sample) + nz * u;
    if (excluded(s, u, x, z)) continue;
    return [{ s, u, x, z, seed: subSeed(road.seed, `large-form-anchor-look:${index}`) }];
  }
  return [];
}

/** The three kinds `chooseLargeFormAnchor` may draw at a guaranteed site. */
const LARGE_FORM_ANCHOR_KINDS = ['rock', 'shrub', 'log'] as const;

/**
 * What `chooseLargeFormAnchor` resolves once per chunk and every
 * `buildScatter` call for rock/shrub/log reads.
 */
interface LargeFormAnchor {
  site: LargeFormAnchorSite;
  kind: (typeof LARGE_FORM_ANCHOR_KINDS)[number];
  /**
   * Continues past the kind draw, so appearance (rotation, scale, colour)
   * is one unbroken stream from `site.seed` rather than a second generator
   * re-reading the same first value the kind choice already spent.
   */
  look: Rand;
}

/* ======================================================================
 * Stop dressing: seeing the event before you reach it.
 *
 * DESIGN.md v0.8 item 7, human-set: "A stop should announce itself down the
 * road before you reach it — a lit signpost, listeners already gathered at a
 * busk spot, campfire smoke on the evening sky — so walking toward something
 * is anticipation, not surprise."
 *
 * The listeners are `RoadStage`'s and appear when you arrive. What is here is
 * the other half: **static world geometry standing at the stop all day**, so
 * that the thing you are walking toward is visible from a hundred metres out
 * rather than assembling itself at your feet.
 *
 * It lives in the streamer rather than in the stage for the same reason the
 * landmarks do: it is a property of the day's seed, it belongs to a place on
 * the road and not to a moment in the walk, and it has to stream in and out
 * with the chunk that contains it. `RoadStage` is untouched by any of this.
 *
 * Three kinds, and one deliberate absence.
 *
 * - **Busk** gets the loudest mark in the set: a banner pole with a lit
 *   lantern and a stack of crates. It is announcing a stage, and it is the
 *   only dressing carrying its own light — which the art rules allow,
 *   because a lantern is fire.
 * - **Encounter** (and the crossroads that shares its phase) gets a cool
 *   stone cairn under a leaning marker. An encounter is a meeting, not a
 *   stage; it should read as *something is here* and not as *come and see*.
 * - **Campfire** gets no object at all — only its smoke, which is the one
 *   thing in this file legible from the far end of the streamer's reach and
 *   is exactly what the human asked for by name.
 * - **Vista** gets nothing, on purpose. A vista *is* the view; furniture
 *   standing in front of it would be competing with the thing it announces.
 * ====================================================================== */

/**
 * How far off the centreline the nearest dressing may be pitched.
 *
 * The promise is that nothing here ever stands on the walking lane, and this
 * is where it is kept — not by a test on the finished mesh but by the offset
 * every site is drawn from. The packed carriageway is 1.7 m either side and
 * the worn shoulder finishes at 2.9; the widest footprint any of these
 * shapes reaches from its own origin is about 1.1 m (the busk pitch's
 * crates), so a marker centred at 3.6 m leaves 0.8 m of untouched shoulder
 * even at its nearest corner, and the busk pitch — pushed a further 1.6 m out
 * because it is the wide one — leaves more than three.
 */
export const STOP_DRESSING_CLEARANCE_M = SHOULDER + 0.7;
/** Lateral offsets, as a band. Camera-left; see `dressingSide` below. */
const BUSK_OFFSET_M: [number, number] = [STOP_DRESSING_CLEARANCE_M + 1.6, STOP_DRESSING_CLEARANCE_M + 2.4];
/**
 * How far past the stop a busk's pitch stands (M118, run 549). It was at his elbow, where
 * the busk's own shot, close behind him and looking up the lane, left it off the
 * side. Here it hangs over the crowd's heads. Nearer runs off a tall phone's edge.
 */
export const PITCH_AHEAD_M: [number, number] = [12, 13.6];
/**
 * Out past whoever is met (M162, run 587). At 3.6 to 4.8 it stood between them and the walk's
 * camera, and hid four animals in 25 as he came up to them. Run `tools/meeting-stone.mjs`.
 */
const CAIRN_OFFSET_M: [number, number] = [6.4, 7.6];
/**
 * How far short of the meeting its marker stands (M56, run 486). It was within
 * 1.6 m of the stop either way, which is exactly where the bard's company is
 * stood: a 2.9 m stone at the elbow of a half-metre fox. It has done its work
 * once he is up to it, so he walks past it first.
 */
export const CAIRN_BEFORE_M: [number, number] = [3.8, 5.2];
/** The ground somebody is met on, from the stop: on, out to the side, and round. */
const MEETING_GROUND_M = { ahead: 2.4, out: 3.8, radius: 3 };
/** Distinct base shapes per dressing kind, so two busk pitches are not twins. */
export const DRESSING_VARIANTS = 3;
export const dressingSeed = (variant: number): number => 600 + variant * 149;

/**
 * Which side of the road dressing stands on: camera-left, always.
 *
 * The same rule and the same reason as `LANDMARK_VIEW_BIAS` — the rig stands
 * the camera to one side of the bard and aims it ahead of him, so the road
 * occupies the right of the frame and the *left* is the part with nothing in
 * it. A marker on the right is a marker that is never in shot until you are
 * standing on it, which is the precise failure this feature exists to fix.
 * `roadOffset`'s sign convention (positive on the road's right) makes this
 * negative.
 */
const DRESSING_SIDE = -1;

/** What a stop's dressing is made of. Not the stop kind: two kinds share one. */
const SMOKE_OPACITY = 0.52;
const SMOKE_FULL_M = 45;
const SMOKE_GONE_M = 20;

type DressingShape = 'pitch' | 'wayside' | 'smoke';

function dressingShapeFor(kind: RoadStopKind): DressingShape | null {
  if (kind === 'busk') return 'pitch';
  if (kind === 'encounter' || kind === 'crossroads') return 'wayside';
  if (kind === 'campfire') return 'smoke';
  return null;
}

/** One dressed stop, resolved to a world position. */
export interface StopDressingSite {
  shape: DressingShape;
  /** Distance along the road, for the biome the dressing is painted from. */
  s: number;
  seed: number;
  /** Signed lateral offset from the centreline. Negative is camera-left. */
  u: number;
  x: number;
  y: number;
  z: number;
  rotation: number;
  variant: number;
  /** Ground kept clear of trees and big scatter, so nothing stands in front. */
  radius: number;
  /** Where somebody will be stood, kept clear in the same way. */
  meeting?: { x: number; z: number };
}

function meetingGround(road: DailyRoad, stopS: number): { x: number; z: number } {
  const at = sampleRoad(road, stopS + MEETING_GROUND_M.ahead);
  const u = DRESSING_SIDE * MEETING_GROUND_M.out;
  return { x: at.x + Math.cos(at.heading) * u, z: roadZ(at) - Math.sin(at.heading) * u };
}

/**
 * Every dressed stop on a day's road, in road order.
 *
 * A pure function of the road, which is what makes it testable and what makes
 * it deterministic in the way this game means the word: two players walking
 * the same day see the same banner on the same pole. Each site draws from its
 * own stop's `seed` — never from a shared stream — so adding a kind here can
 * never re-roll the stops around it.
 *
 * Cheap enough to call once and keep: a day has fifteen or so stops.
 */
export function stopDressingSites(road: DailyRoad): StopDressingSite[] {
  const sites: StopDressingSite[] = [];
  for (const stop of road.stops) {
    const shape = dressingShapeFor(stop.kind);
    if (!shape) continue;
    const rand = mulberry32(subSeed(stop.seed, 'dressing'));
    const variant = Math.floor(rand() * DRESSING_VARIANTS);

    if (shape === 'smoke') {
      // Placed from the camp's *own* layout rather than from a guess, so the
      // plume stands over the fire it belongs to when the camp is finally
      // pitched. `campfireLayout` is pure and is the one authority on where
      // that fire is; asking it here is what stops the smoke and the flame
      // being two independent opinions about the same camp.
      const at = sampleRoad(road, stop.s);
      const layout = campfireLayout(stop.seed, at.heading);
      const x = at.x + layout.fire.x;
      const z = roadZ(at) + layout.fire.z;
      sites.push({
        shape,
        s: stop.s,
        seed: stop.seed,
        u: roadOffset(layout.fire.x, layout.fire.z, at.heading),
        x,
        y: terrainHeight(road, x, z),
        z,
        rotation: rand() * Math.PI * 2,
        variant,
        radius: 3.2,
      });
      continue;
    }

    const band = shape === 'pitch' ? BUSK_OFFSET_M : CAIRN_OFFSET_M;
    const along =
      shape === 'pitch'
        ? randRange(rand, PITCH_AHEAD_M[0], PITCH_AHEAD_M[1])
        : -randRange(rand, CAIRN_BEFORE_M[0], CAIRN_BEFORE_M[1]);
    const at = sampleRoad(road, stop.s + along);
    const u = DRESSING_SIDE * randRange(rand, band[0], band[1]);
    const nx = Math.cos(at.heading);
    const nz = -Math.sin(at.heading);
    const x = at.x + nx * u;
    const z = roadZ(at) + nz * u;
    sites.push({
      shape,
      s: at.s,
      seed: stop.seed,
      u,
      x,
      y: terrainHeight(road, x, z),
      z,
      // A pitch is turned to face along the road, because that is where the
      // people it is advertising to are coming from — and because its
      // crossbar reaches out in local +X, which that turn points at the lane,
      // so the lantern hangs over the verge rather than out in the field. A
      // cairn has no front and faces anywhere.
      rotation: shape === 'pitch' ? at.heading + randRange(rand, -0.3, 0.3) : rand() * Math.PI * 2,
      variant,
      radius: shape === 'pitch' ? 3.6 : 2.0,
      meeting: shape === 'wayside' ? meetingGround(road, stop.s) : undefined,
    });
  }
  return sites;
}

/* ======================================================================
 * The village's houses (M55, run 485). A village was trees and bushes: tonight's
 * page draws a cottage for it, and nobody ever walked past one.
 * ====================================================================== */

/**
 * Light on the shaded side of what people built (`fill` in painterly.ts; M116, run 546).
 * Without it a cream wall was navy at noon and near black at four, and so was the
 * busk's banner. 0.6 and the wall has no shaded side left. Not the trees: it flattens them.
 */
export const BUILT_FILL = 0.4;

/**
 * Light through the leaves on a tree's shaded side: without it a crown overhead is a black slab
 * (run 555). At 0.35 it was still a navy one by a river, trunk and all (M178, run 599); at 1.2 a noon
 * wood loses its darks (`frame-quality.mjs`), and at 2 a tree is a pale cut-out.
 */
const LEAF_FILL = 0.8;

/**
 * The same for a bush, and for a boulder or a fallen log (M176, run 598). They stand right
 * behind whoever is met, on sunlit grass: without it they were navy lumps there all afternoon,
 * the darkest things in the picture. A bush's leaves face the sky, so little of this reaches the
 * eye; at 3.6 they glow.
 */
const BUSH_FILL = 2.6;
const ROCK_FILL = 1.2;

/** Between the middle of a cottage and the lane. An upright phone sees 10 degrees either side: further out is never in the picture. */
export const COTTAGE_OFFSET_M: [number, number] = [7.4, 9.6];
/** Along the lane from one door to the next. The rest of the band is fields. */
const COTTAGE_SPACING_M: [number, number] = [17, 25];
const COTTAGE_MAX = 5;
/** Clear of the seam where the country changes. */
const COTTAGE_BAND_MARGIN_M = 22;
/** Clear of the place where people are stood, and of the fire. */
const COTTAGE_STOP_MARGIN_M = 13;
/**
 * This far past a busk the houses stand across the lane from its banner (M190, run 609). On its
 * side one was right behind it all the way there, whatever its setback, and the cloth and the lamp were
 * lost on an orange roof: one road in five. Further on a house is small and in the haze.
 */
export const COTTAGE_BUSK_AHEAD_M = 70;
/**
 * And as far as this past a view, across the lane from the arches or the bell gate, if one stands
 * there (M203, run 618): roofs filled the openings, and the two made one lump. Not on other legs:
 * an upright phone passes a house on that side without seeing it.
 */
const COTTAGE_VIEW_ACROSS_M = 140;
/** A view looks up the road. Nobody's roof belongs in it. */
const COTTAGE_VIEW_AHEAD_M = 60;
/** More fall than this from corner to corner and the ground is no place to build. */
const COTTAGE_MAX_FALL_M = 1.7;
export const COTTAGE_SEEDS = [151, 157];
/** Ground kept clear of trees and bushes, so that a house can be seen. */
const COTTAGE_RADIUS_M = 5.6;
/** How far down the lane its front garden is centred. A wayside tree stood across the door. */
const COTTAGE_GARDEN_M = 9;

export interface CottageSite {
  s: number;
  /** Signed offset from the centreline. */
  u: number;
  x: number;
  y: number;
  z: number;
  rotation: number;
  scale: number;
  /** 0 to 1: how light this one's limewash is. */
  wash: number;
  radius: number;
  /** The front garden: ground between the door and whoever is walking up to it. */
  garden: { x: number; z: number };
  /** Which band's village it is part of. */
  village: number;
}

/** Every cottage on a day's road. A property of the seed, on a stream of its own. */
export function cottageSites(road: DailyRoad, view?: ViewPlaceKind): CottageSite[] {
  const sites: CottageSite[] = [];
  road.bands.forEach((band, b) => {
    if (band.biomeId !== 'village') return;
    const rand = mulberry32(subSeed(road.seed, `cottages:${b}`));
    const from = band.startS + (b === 0 ? 30 : COTTAGE_BAND_MARGIN_M);
    const to = Math.min(band.endS - COTTAGE_BAND_MARGIN_M, road.lengthM - 40);
    // One cluster, not a street all the way: arriving at houses is an event.
    const reach = COTTAGE_MAX * COTTAGE_SPACING_M[1];
    let s = from + rand() * Math.max(0, to - from - reach);
    let built = 0;
    while (s <= to && built < COTTAGE_MAX) {
      // Two in three on `DRESSING_SIDE`, where the camera looks; the others are
      // what makes it a lane between houses from further down the road.
      const behindBanner = road.stops.some((stop) => stop.kind === 'busk' && s > stop.s && s - stop.s < COTTAGE_BUSK_AHEAD_M);
      const behindView = view !== undefined && isSeenThrough(view) && road.stops.some((stop) => stop.kind === 'vista' && s > stop.s && s - stop.s < COTTAGE_VIEW_ACROSS_M);
      const side = built % 3 === 1 || behindBanner || behindView ? -DRESSING_SIDE : DRESSING_SIDE;
      const u = side * randRange(rand, COTTAGE_OFFSET_M[0], COTTAGE_OFFSET_M[1]);
      const scale = randRange(rand, 0.95, 1.15);
      const turn = randRange(rand, 0.35, 0.75);
      const wash = rand();
      const step = randRange(rand, COTTAGE_SPACING_M[0], COTTAGE_SPACING_M[1]);
      const site = standCottage(road, b, s, u, scale, turn, wash);
      if (site) {
        sites.push(site);
        built += 1;
        s += step;
      } else {
        s += 6;
      }
    }
  });
  return sites;
}

function standCottage(
  road: DailyRoad,
  village: number,
  s: number,
  u: number,
  scale: number,
  turn: number,
  wash: number,
): CottageSite | null {
  for (const stop of road.stops) {
    const ahead = s - stop.s;
    if (Math.abs(ahead) < COTTAGE_STOP_MARGIN_M) return null;
    if (stop.kind === 'vista' && ahead > 0 && ahead < COTTAGE_VIEW_AHEAD_M) return null;
  }
  const at = sampleRoad(road, s);
  const x = at.x + Math.cos(at.heading) * u;
  const z = roadZ(at) - Math.sin(at.heading) * u;
  // The door looks at the lane, turned back toward whoever is walking up it.
  const side = Math.sign(u);
  const rotation = at.heading - side * (Math.PI / 2 + turn);
  const l = COTTAGE_HALF_LENGTH_M * scale;
  const d = COTTAGE_HALF_DEPTH_M * scale;
  let low = Infinity;
  let high = -Infinity;
  for (const [cx, cz] of [[-l, -d], [l, -d], [-l, d], [l, d]]) {
    const y = terrainHeight(
      road,
      x + Math.cos(rotation) * cx + Math.sin(rotation) * cz,
      z - Math.sin(rotation) * cx + Math.cos(rotation) * cz,
    );
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  if (high - low > COTTAGE_MAX_FALL_M) return null;
  const gate = sampleRoad(road, s - COTTAGE_GARDEN_M);
  const garden = {
    x: gate.x + Math.cos(gate.heading) * side * 6,
    z: roadZ(gate) - Math.sin(gate.heading) * side * 6,
  };
  const y = low + (high - low) * 0.6;
  return { s, u, x, y, z, rotation, scale, wash, radius: COTTAGE_RADIUS_M, garden, village };
}

interface Chunk {
  index: number;
  group: Group;
  meshes: Array<Mesh | InstancedMesh>;
  /**
   * Which scatter kinds this chunk was built with, one bit each.
   *
   * A chunk is born seven chunks ahead of the bard — four hundred metres —
   * where every kind is out of LOD range, and until this existed it kept
   * that emptiness for the rest of its life. The effect was that the meadow
   * had grass in it for the first two chunks of a walk and never again:
   * everything the player ever walked through had been built at four hundred
   * metres and carried nothing but trees. It survived this long because the
   * screenshot tool jumps the bard by hundreds of metres at a time, which
   * happens to rebuild the chunks around him at the right detail, so posed
   * frames looked right and play did not.
   */
  detail: number;
}

/** How a chunk's `patched` plants are cut up: lengths along the lane, and near and far on each side. */
const PATCHES_ALONG = 3;
const PATCH_NEAR_M = 14;
const PATCHES = PATCHES_ALONG * 4;

/**
 * The patch a plant falls in, and which of the four variants it is there: two of them
 * near the lane, one far out, where a tuft is too small to tell. Neighbours differ.
 * `along` is 0..1 down the chunk, `u` metres across from the lane.
 */
export function patchAt(along: number, u: number, variant: number): { patch: number; variant: number } {
  const row = Math.min(PATCHES_ALONG - 1, Math.max(0, Math.floor(along * PATCHES_ALONG)));
  const right = u > 0 ? 1 : 0;
  const far = Math.abs(u) > PATCH_NEAR_M;
  const pair = ((row + right) % 2) * 2;
  return { patch: row * 4 + right * 2 + (far ? 1 : 0), variant: far ? (row + right * 2) % 4 : pair + (variant >> 1) };
}

/** Which kinds are in range at this distance, as a bit per kind. */
function detailAt(distanceM: number): number {
  let detail = 0;
  for (let i = 0; i < SCATTER_KINDS.length; i++) {
    if (distanceM <= SCATTER_KINDS[i].lodRange) detail |= 1 << i;
  }
  return detail;
}

/**
 * The chunk indices the streaming window wants around chunk `centre`, in
 * index order: `behind` back and `ahead` forward, clipped to the road (and
 * one chunk past its end, so the last stretch has ground beyond it).
 */
export function chunkWindow(centre: number, ahead: number, behind: number, roadLengthM: number): number[] {
  const out: number[] = [];
  for (let i = centre - behind; i <= centre + ahead; i++) {
    if (i < 0) continue;
    if (i * CHUNK_LENGTH > roadLengthM + CHUNK_LENGTH) continue;
    out.push(i);
  }
  return out;
}

/**
 * How many chunks either side of the bard's own are built before the first
 * frame when `update` is asked to defer (see `update`'s `deferFar`).
 *
 * One: the camera rides a few metres behind the bard, so the chunk behind
 * can be in its near field, and the chunk ahead is the first sixty-odd
 * metres of road the opening shot looks down. Everything past that sits
 * 100-400 m out in the aerial perspective and arrives over the next frames.
 */
export const BOOT_NEAR_RADIUS = 1;

/**
 * The window chunk to build next, or undefined when the window is full.
 *
 * Nearest first, and ahead before behind at equal distance, because the
 * camera looks down the road. Pure so the deferred boot's order and its
 * end state can be tested without a GPU.
 */
export function nextMissingChunk(
  window: readonly number[],
  loaded: (index: number) => boolean,
  centre: number,
): number | undefined {
  let best: number | undefined;
  let bestKey = Infinity;
  for (const i of window) {
    if (loaded(i)) continue;
    const key = Math.abs(i - centre) * 2 + (i < centre ? 1 : 0);
    if (key < bestKey) {
      bestKey = key;
      best = i;
    }
  }
  return best;
}

/** There and back, for the great bell: a heavy thing. */
const BELL_SWING_SEC = 1.9;

export interface WorldStreamerOptions {
  /** Fires reached before this road: says what stands at its view. */
  campfires?: number;
  /** Chunks kept loaded ahead of the bard. */
  ahead?: number;
  /** Chunks kept loaded behind. Fewer than ahead: you rarely look back. */
  behind?: number;
  foliageDensity?: number;
  castShadows?: boolean;
  /** Tonight's camp is the festival's: its grounds need bare ground too. */
  festival?: boolean;
}

/** Ground the festival's stalls and stage stand on. */
const FESTIVAL_BARE_M = 13;

/**
 * A lone tree, drawn the way the woods are. As a plain mesh it was the only
 * thing in sight asking for its own build of the leaf shader, tens of ms of a phone's first frame (run 637).
 */
function asWoodOfOne(geometry: BufferGeometry, material: ShaderMaterial): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, 1);
  mesh.setMatrixAt(0, new Matrix4());
  mesh.setColorAt(0, new Color(1, 1, 1));
  return mesh;
}

export class WorldStreamer {
  readonly group = new Group();

  private readonly road: DailyRoad;
  private readonly globals: PainterlyGlobals;
  private readonly chunks = new Map<number, Chunk>();
  private readonly ahead: number;
  private readonly behind: number;
  private readonly density: number;
  private readonly castShadows: boolean;

  private readonly terrainMaterial: ShaderMaterial;
  private readonly foliageMaterial: ShaderMaterial;
  /** foliageMaterial with `BUSH_FILL`: grass is lit from the sky and needs none. */
  private readonly bushMaterial: ShaderMaterial;
  private readonly solidMaterial: ShaderMaterial;
  private readonly houseMaterial: ShaderMaterial;
  private readonly windowMaterial: ShaderMaterial;
  /** Open water: the one surface in the world with no albedo of its own. */
  private readonly waterMaterial: ShaderMaterial;
  /** solidMaterial with the haze halved, for the things the road aims at. */
  private readonly landmarkMaterial: ShaderMaterial;
  /** Stop dressing: the landmark treatment, with less haze again. */
  private readonly dressingMaterial: ShaderMaterial;
  /** The busk lantern's glass: the one roadside surface lit from inside. */
  private readonly lanternMaterial: ShaderMaterial;
  /** The camp's plume. The only translucent thing in the world. */
  private readonly smokeMaterial: ShaderMaterial;
  private readonly trunkMaterials = new Map<string, ShaderMaterial>();

  /** Scratch objects; the chunk builder runs on a walking player's frame. */
  private readonly scratchPos = new Vector3();
  private readonly scratchQuat = new Quaternion();
  private readonly scratchScale = new Vector3();
  private readonly scratchColor = new Color();
  private readonly scratchSlope: GroundSlope = { dx: 0, dz: 0 };
  private readonly upAxis = new Vector3(0, 1, 0);
  private readonly scratchNormal = new Vector3();
  private readonly scratchTilt = new Quaternion();

  private lastCentre = Number.NaN;
  /**
   * The window as of the last centre change, with true while some of it has
   * not been built yet (only after a deferred `update`). One chunk is added
   * per later `update` until it is whole; see `fillOne`.
   */
  private window: number[] = [];
  private windowIncomplete = false;

  /**
   * The river, as the two things that are constant for a whole day's road.
   *
   * One river, one side, all day. The alternative — a side chosen per band —
   * puts a discontinuity in the channel's own centreline at every boundary,
   * and since the terrain ribbon grows its columns around that centreline a
   * jump would tear the mesh across the row the two bands share. One river
   * that the road meets, leaves and meets again is also the better reading:
   * it is the same water, and the walk is going somewhere. Which side: `riverSideAt`.
   */
  private readonly riverSide: number;
  /** Where it goes under the lane, if this road has room for that, and how high it is there. */
  private readonly bridgeS: number | null;
  private readonly bridgeWaterY: number;
  private bridgeShape: BufferGeometry | null = null;
  /** Where somebody is met on the river's own land. */
  private readonly riverMeetings: number[];
  private readonly riverGoesRound: ReadonlyArray<{ s: number; u: number }>;
  private readonly riverCourseSeed: number;
  private readonly riverWidthSeed: number;
  /**
   * Profiles by whole metre of `s`.
   *
   * Quantised on purpose rather than as an optimisation that happens to be
   * lossy: every consumer — the ribbon's columns, the water strip, the reeds,
   * the suppression test — has to be looking at the *same* channel, and the
   * cheapest way to guarantee that across three call sites with three
   * different sampling rates is to make the profile a function of `round(s)`
   * by construction. The level drifts by under two centimetres across a
   * bucket.
   */
  private readonly riverProfiles = new Map<number, RiverProfile>();
  private readonly riverScratch: RoadSample = { s: 0, x: 0, y: 0, heading: 0 };
  private readonly riverColumns: number[] = [];

  /**
   * Patches of ground the scatter keeps out of.
   *
   * The camp is the only thing that asks for one, and it has to ask, because
   * the streamer places shrubs from 5.9 m off the centreline outward and the
   * layout puts the fire between 5.8 and 7.4 m out — so a camp is pitched
   * *in the bushes* by construction. What that looked like was worse than it
   * sounds: at the resting framing a single waist-high shrub stood between
   * the camera and the flame, and the day's emotional anchor was a dark green
   * lump with one triangle of fire showing over the top. Nobody pitches a
   * camp in a thicket, and the rule that the warmest light in a frame comes
   * from the fire cannot survive an occluder.
   *
   * Known from the road's first metre (run 535): the camp is seen from far
   * off now, and asking for its ground on arrival rebuilt every chunk there.
   */
  private readonly clearings: Array<{ x: number; z: number; radius: number }> = [];

  /** Resolved landmarks by slot; null means "this stretch has no brow". */
  private readonly landmarkSlots = new Map<number, Landmark | null>();

  /**
   * Every dressed stop on the day's road, resolved once.
   *
   * Not memoised per chunk like the landmarks are, because there is no search
   * to amortise: a site is a couple of road samples and a day has fifteen of
   * them, so the whole set costs less than one landmark's ridge hunt.
   */
  private readonly dressings: StopDressingSite[];

  /** Tonight's fire: where along the road, and how far to which side. */
  private camp: { s: number; u: number; x: number; z: number; layout: CampfireLayout } | null = null;

  private readonly cottages: CottageSite[];
  private readonly viewPlaces: ViewPlace[];
  /** The mill's sails or the great bell, while its chunk stands. Nothing else in the world moves by itself. */
  private mover: Mesh | null = null;
  private moverSwings = false;
  /** How hard the notes have pushed it. */
  private moverPush = 0;
  private moverAngle = 0;
  private swingSec = 0;
  private readonly villages = new Map<number, { walls: BufferGeometry; lamps: BufferGeometry }>();
  private lampsLit = 0;

  /** Chunks waiting to be rebuilt at a higher level of detail. */
  private readonly pending: number[] = [];

  constructor(
    road: DailyRoad,
    globals: PainterlyGlobals,
    options: WorldStreamerOptions = {},
  ) {
    this.road = road;
    this.globals = globals;
    this.ahead = options.ahead ?? 7;
    this.behind = options.behind ?? 3;
    this.density = options.foliageDensity ?? 1;
    this.castShadows = options.castShadows ?? true;
    this.group.name = 'world';

    this.riverCourseSeed = subSeed(road.seed, 'river/course');
    this.riverWidthSeed = subSeed(road.seed, 'river/width');
    this.bridgeS = bridgeAt(road);
    this.riverSide = riverSideAt(road, this.bridgeS);
    this.riverMeetings = meetingsByRiver(road).map((stop) => stop.s);
    const under = this.bridgeS;
    this.bridgeWaterY =
      under === null ? 0 : Math.min(...[-9, -4, 0, 4, 9].map((d) => sampleRoad(road, under + d).y)) - BRIDGE_CLEAR_M;
    this.dressings = stopDressingSites(road);
    this.keepCampClear(options.festival ?? false);
    const view = viewPlaceOfLeg(options.campfires ?? 0);
    this.cottages = cottageSites(road, view);
    this.riverGoesRound = [
      ...this.cottages,
      ...road.stops.flatMap(({ kind, s }) => (kind === 'vista' ? [{ s: s + VIEW_PLACE_AHEAD_M.windmill, u: -VIEW_PLACE_RIGHT_M }] : [])),
    ];
    this.viewPlaces = viewPlaces(road, (x, z) => {
      const river = this.riverAt(z);
      const at = sampleRoad(road, z);
      return river.strength > 0 && riverDistance(river, (x - at.x) * Math.cos(at.heading)) < river.reach + 1;
    }, this.cottages, view);

    // Three materials for the whole world. Vertex and instance colours carry
    // every difference between a village oak and a riverside willow, which
    // is what keeps this at three shader programs instead of thirty.
    this.terrainMaterial = createPainterlyMaterial(globals, {
      surface: 'soil',
      color: 0xffffff,
      colorVariant: 0xd8c98f,
      grain: 0.55,
      grainScale: 0.11,
      rim: 0.05,
      rimPower: 3.5,
      vertexColors: true,
      groundTones: 1,
      /**
       * Wide enough that the ground does not band at all.
       *
       * This was 0.13 and it produced the worst artifact in the game: three
       * soft-edged slabs the size of buildings lying across the fields, which
       * read as broken shadow maps. The cause is that the banding is a
       * *screen-space* effect being applied to a surface whose normal varies
       * over hundreds of metres — the band edges are only 0.07 wide in `lit`,
       * but on a near-flat plane 0.07 of `lit` is a hundred metres of ground,
       * so an edge meant to read as a brush stroke spreads into a stripe
       * across the whole frame.
       *
       * The fix is per-material rather than in the shader, because the
       * banding is right everywhere else: a tree trunk or a rock crosses the
       * same 0.07 within a few centimetres and gets exactly the crisp toon
       * terminator it is meant to. Only the ground is big and flat enough to
       * be a problem, so only the ground gets a softness wide enough to
       * collapse the three bands into the smooth ramp they are approximating.
       * Cast shadows are untouched by this — they multiply `sunAmount` after
       * the bands — so the long raking dawn shadows still land.
       */
      bandSoftness: 0.45,
      /*
       * Down from 0.42 (task 183's depth lever, wave 8's value lens
       * concurring from the other direction). Measured on final frames
       * (tools/shadowcast.mjs): a cast shadow on this ground dropped the
       * surface 0.08-0.12 in V against a lit value of 0.31-0.6 — 18-29% of
       * lit — while the reference's shadowed ground drops 0.31 against 0.77,
       * a 40% bite. "Blurred and only one step dark... they read as smudges
       * of dirt rather than as shapes with a caster" is four lenses saying
       * that same ratio in words. The colour side was fixed first
       * (CAST_SHADOW_HUE), so what deepens here deepens as
       * COLOUR, not as grey — the order of those two changes matters.
       * Depth only, one variable: the fray/edge work is untouched, and if
       * the next wave still reads smear, softness is its own run.
       */
      shadowDepth: 0.14,
    });

    // Vertex colours are on for the scatter materials too, and they are not
    // carrying the plant's colour — the instance colour does that. They
    // carry a *vertical gradient*, painted into each geometry, so a blade of
    // grass is dark where it meets the soil and a boulder is dark where it
    // is bedded in. It is the cheapest available substitute for contact
    // occlusion on meshes that cannot afford to receive a shadow map.
    /*
     * The grain came down from 0.55 to 0.26 and got four times coarser
     * (`grainScale` 0.5 to 0.13), and the variant it swings toward was pulled
     * most of the way back to white.
     *
     * This is the "dark stipple that reads as compression noise" three
     * separate critiques named in the same frames. The arithmetic behind the
     * complaint: `grainScale` 0.5 puts the noise's period at about two metres,
     * which is *smaller than the clumps it lands on* and, past twenty metres,
     * smaller than a pixel — so what it does at any distance the player
     * actually looks at is dither the value of every tuft independently. That
     * is the definition of speckle. Meanwhile `uGrain` 0.55 toward a variant
     * whose blue channel is 0.60 meant the dark end of the dither cost a tuft
     * a fifth of its value, per plant, at random.
     *
     * Coarse and gentle is what the term is for. At 0.13 the period is about
     * eight metres, so a whole patch of meadow drifts together and the drift
     * reads as ground varying rather than as plants disagreeing — which is
     * also what the terrain's own grain is set up to do (0.11, for exactly
     * this reason, and the two are now within a hair of each other on purpose).
     */
    const plants: Parameters<typeof createFoliageMaterial>[1] = {
      color: 0xffffff,
      colorVariant: 0xefe9cf,
      grain: 0.26,
      grainScale: 0.13,
      sway: 0.2,
      swaySpeed: 1.5,
      matterAttribute: true,
      swayAttribute: true,
      vertexColors: true,
      /*
       * **Flat shading off, and this is the fix the other two were waiting
       * for.**
       *
       * `flatShading` derives the normal from the screen-space
       * derivative of the world position — `cross(dFdx(P), dFdy(P))`. That is
       * exact for a surface that covers several pixels and it is *noise* for
       * one that does not: a blade of grass is two or three centimetres wide,
       * so past a few metres it covers one or two pixels, and the neighbouring
       * fragments the derivative is taken against belong to a different blade,
       * to a different triangle of the same blade, or to the ground behind it.
       * Every blade was therefore being lit by an essentially arbitrary normal.
       *
       * That is why the meadow read as litter at every hour and under every
       * palette, and why two rounds of fixing it from the albedo side barely
       * moved: `skywardNormals` has been carefully tilting these normals toward
       * the sky since Run 45, `bandSoftness` was widened to stop the bands
       * stepping between them, and the shader was throwing both away before
       * the light was ever evaluated. Measured at noon, with the sun
       * overhead and every blade's true normal within eight degrees of
       * vertical, one tuft still ran from near-white to dark forest green.
       *
       * Nothing loses its facets for this. Every geometry here is non-indexed
       * and calls `computeVertexNormals`, which writes the FACE normal into
       * each of a triangle's three vertices — so the interpolated normal is
       * already constant across a face, and a shrub or a fern keeps exactly
       * the hard low-poly facets it had. The only shapes that change are the
       * ones `skywardNormals` deliberately edited, which is the whole point.
       */
      flatShading: false,
      shadowDepth: 0.5,
      /*
       * Soft bands, where every other opaque surface in the world takes the
       * default 0.07.
       *
       * A cel terminator is a stylisation of a *large* surface turning away
       * from the light, and the ground already has its own softness (0.45) for
       * exactly the reason that the band edge has to be small against the
       * thing it crosses. A blade of grass is the opposite case and the
       * default was failing it in the other direction: the whole blade is
       * narrower than one band edge, so each triangle landed wholly inside one
       * band or another and neighbouring blades came out a full light-step
       * apart. That is the per-blade flicker every critique of these frames
       * described — pale shard, dark shard, pale shard — and it is why a tuft
       * read as a handful of scattered debris rather than as one plant. With
       * a soft ramp a tuft varies across itself instead of stepping.
       */
      bandSoftness: 0.3,
      /*
       * Almost no rim, where the default is 0.2.
       *
       * `painterly.ts` already records that a flat additive rim turns grass
       * white, "because blades are thin and seen edge-on, so fresnel sits near
       * 1 across the whole blade rather than at its edge", and scales the term
       * by albedo to stop it. Scaling by albedo bounds the damage; it does not
       * remove it, because the term is still applied at full fresnel to every
       * fragment of every blade. At golden hour, where `rimColor` is two
       * thirds sun and `sunWrap` is at its highest, that measured as the whole
       * meadow coming out as pale straw shards over dark olive ground — a
       * value break of a stop and a half between a plant and the ground it
       * grows in, which is the litter read arriving by a third route after the
       * albedo and the band edges were both fixed.
       *
       * Grass does not need a rim to separate from the background; it needs to
       * NOT separate from the ground it belongs to. Kept just above zero so a
       * shrub against a bright sky still has an edge.
       */
      rim: 0.07,
      // The gradient already darkens the base; doubling up on baseShade
      // buried the bottom third of every tuft in near-black.
      baseShade: 0.12,
      baseShadeHeight: 0.25,
    };
    this.foliageMaterial = createFoliageMaterial(globals, plants);
    this.bushMaterial = createFoliageMaterial(globals, { ...plants, fill: BUSH_FILL });

    this.solidMaterial = createPainterlyMaterial(globals, {
      surface: 'stone',
      color: 0xffffff,
      colorVariant: 0xbfae94,
      grain: 0.6,
      grainScale: 0.7,
      rim: 0.16,
      baseShade: 0.16,
      baseShadeHeight: 0.3,
      vertexColors: true,
      flatShading: true,
      matterAttribute: true,
      swayAttribute: true,
      sway: 0,
      fill: ROCK_FILL,
      // Closed shapes, so nobody sees the inside. It lets the stones share the
      // plants' shader program, one fewer before the first note (run 477).
      side: DoubleSide,
    });
    this.solidMaterial.shadowSide = BackSide;

    // The stones' own settings on purpose: a house and its lamps are more
    // uniforms for a program the road already has.
    const house = {
      color: 0xffffff,
      vertexColors: true,
      flatShading: true,
      matterAttribute: true,
      swayAttribute: true,
      sway: 0,
      fogScale: 0.6,
      side: DoubleSide,
    } as const;
    this.houseMaterial = createPainterlyMaterial(globals, {
      ...house,
      surface: 'stone',
      colorVariant: 0xe6dac4,
      grain: 0.35,
      grainScale: 0.7,
      rim: 0.12,
      // A village is one mesh on a slope, so its lowest metre is not a wall's foot.
      baseShade: 0,
      fill: BUILT_FILL,
    });
    this.houseMaterial.shadowSide = BackSide;
    this.windowMaterial = createPainterlyMaterial(globals, {
      ...house,
      surface: 'glass',
      colorVariant: 0xffc27a,
      grain: 0.2,
      emissive: 0xffa848,
      emissiveStrength: 0,
      fogScale: 0.3,
    });

    /*
     * The same material as the scatter above, with the haze turned down.
     *
     * A landmark exists to be walked toward, and measured against the frames
     * it was failing at exactly that: a chapel on a ridge at 150 m sat within
     * a few per cent of the sky behind it and read as less visible than a
     * nearby tree. The landmark system was placing it correctly — on a ridge,
     * biased to the side of the road the camera can see — and then the fog was
     * dissolving it.
     *
     * 0.5, not 0: a destination that ignores the atmosphere entirely detaches
     * from the country around it and reads as a decal pasted on the sky, which
     * is worse than being faint. Half the haze keeps it sitting in the same
     * air as the ridge it stands on while holding a value step against it.
     */
    this.landmarkMaterial = createPainterlyMaterial(globals, {
      surface: 'stone',
      color: 0xffffff,
      colorVariant: 0xbfae94,
      grain: 0.6,
      grainScale: 0.7,
      rim: 0.16,
      baseShade: 0.16,
      baseShadeHeight: 0.3,
      vertexColors: true,
      flatShading: true,
      swayAttribute: true,
      sway: 0,
      fogScale: 0.5,
      fill: BUILT_FILL,
    });

    /*
     * Stop dressing, which is the landmark material's argument taken one step
     * further because the objects are one step smaller.
     *
     * A landmark is a chapel on a ridge and gets half the world's haze. A
     * busk pole is five metres of timber and half a metre of cloth standing
     * in a hollow, and at 0.5 the frame came back with a *pale post*: the
     * banner had lost its colour entirely, which is the one thing on the
     * marker doing any identifying work. Fog is a mix toward the sky, so what
     * it takes first is chroma, and chroma is exactly what a small distant
     * mark has instead of size.
     *
     * The rest of the treatment is the landmark's, unchanged. These are the
     * two categories of object in this world whose *purpose* is to be seen
     * from far away, and they should not disagree about anything else.
     */
    this.dressingMaterial = createPainterlyMaterial(globals, {
      surface: 'wood',
      color: 0xffffff,
      colorVariant: 0xbfae94,
      grain: 0.6,
      grainScale: 0.7,
      rim: 0.16,
      baseShade: 0.16,
      baseShadeHeight: 0.3,
      vertexColors: true,
      flatShading: true,
      matterAttribute: true,
      swayAttribute: true,
      sway: 0,
      fogScale: 0.28,
      fill: BUILT_FILL,
    });

    /*
     * The busk lantern's glass.
     *
     * The only light in the world that is not the fire and not the music, and
     * it is allowed under the art rules for the reason the brief states: a
     * lantern *is* fire. It behaves like one too — the emissive is the same
     * family the campfire uses, and the strength is set so the glass reads as
     * a source rather than as a pale object, which is the difference between
     * "there is a lantern there" and "there is a white blob there".
     *
     * `fogScale` is lower than the landmarks' because this is the smallest
     * thing in the game asked to be seen from the furthest away: four pixels
     * at 120 m, and haze at the scenery's rate would take most of them.
     */
    this.lanternMaterial = createPainterlyMaterial(globals, {
      surface: 'glass',
      color: 0xffca88,
      colorVariant: 0xffab5c,
      grain: 0.18,
      grainScale: 1.1,
      rim: 0.4,
      rimPower: 2,
      emissive: 0xffb163,
      emissiveStrength: 1.4,
      // A lamp does not have a shaded side worth speaking of.
      shadowDepth: 0.9,
      bandSoftness: 0.8,
      fogScale: 0.26,
    });

    /*
     * The camp's smoke.
     *
     * Three settings here are not taste and would break the plume if moved.
     *
     * `uOpacity` is reached into directly because `PainterlyOptions` has no
     * door for it — the uniform exists and is pinned at 1 for every other
     * material in the world, and this is the only surface that has any reason
     * to be see-through. `depthWrite` off, because a stack of translucent
     * puffs that writes depth punches its own neighbours out of the frame and
     * the column comes back as a lattice.
     *
     * And the sway is the strongest in the game. Every other swaying thing is
     * anchored at both ends by being a plant; a plume is anchored only at the
     * fire, and the whole of what makes it read as smoke rather than as a
     * grey monument is that its top wanders while its root does not.
     */
    this.smokeMaterial = createPainterlyMaterial(globals, {
      surface: 'vapour',
      color: 0xffffff,
      colorVariant: 0xe8e2d8,
      grain: 0.3,
      grainScale: 0.16,
      rim: 0,
      vertexColors: true,
      swayAttribute: true,
      // Soft puff edges (task 181): per-vertex fade, 1 at each puff's
      // centre to 0 at its rim. See fadeAttribute in painterly.ts.
      fadeAttribute: true,
      sway: 0.85,
      swaySpeed: 0.32,
      shadowDepth: 0.88,
      bandSoftness: 1,
      transparent: true,
      fogScale: 0.7,
    });
    // Up from 0.36 with the fade: a squared centre-to-rim falloff halves a
    // puff's average coverage, and 0.36 of that made the 400 m telegraph
    // too faint to read. 0.52 keeps the plume's centre density where the
    // old flat plates sat while the rims now dissolve.
    this.smokeMaterial.uniforms.uOpacity.value = SMOKE_OPACITY;
    this.smokeMaterial.depthWrite = false;

    /*
     * Open water, and the one place a fresnel rim is doing physics rather
     * than drawing an outline.
     *
     * A level surface seen from a camera 1.9 m up at twenty to eighty metres
     * is being looked at within a few degrees of grazing, and at grazing
     * incidence a dielectric returns nearly all of the light that reaches it.
     * `rim` in this shader is `pow(1 - dot(N, V), rimPower)` scaled by the
     * surface's own albedo and tinted between sky and sun — which is, near
     * enough, that. So a strong broad rim on a horizontal plane gives water
     * that brightens toward the far bank and toward the distance without a
     * reflection pass, a second camera, or a line of new shader code.
     *
     * `grainScale` is an order of magnitude coarser than anything else in the
     * world: a twenty-metre period, so the noise reads as slicks and currents
     * across the whole channel rather than as texture on it. And the bands are
     * softened almost flat, because a cel terminator on water is the one place
     * the stylisation reads as a mistake — water has no facets for a hard edge
     * to sit on.
     */
    this.waterMaterial = createPainterlyMaterial(globals, {
      surface: 'water',
      color: 0xffffff,
      colorVariant: 0xdce8ee,
      grain: 0.24,
      grainScale: 0.05,
      // 0.28, not the 0.62 the argument above talks itself into. The physics
      // is right and the amount was not: at grazing incidence `fresnel` is
      // near 1 across the *whole* surface, so a strong rim is not a highlight
      // on water, it is a flat additive wash in sky colour over every pixel of
      // it — measured, the first build came back as a sheet of white paper
      // with no colour and no gradient left in it at all. This is the same
      // mistake the rim term's own comment in `painterly.ts` records being
      // made with grass, for the same reason: a thing seen edge-on has no
      // edge. Turned down until it reads as sheen rather than as light.
      //
      // Now 0: run 421 gave water a real mirror (Fresnel against the sky
      // capture and the last frame), and the rim was standing in for it.
      rim: 0,
      rimPower: 1.5,
      vertexColors: true,
      flatShading: false,
      bandSoftness: 0.4,
      shadowDepth: 0.55,
      sway: 0,
      // Water is the one surface whose *colour* is the whole of what it says.
      // At full haze a channel forty metres off is mixed most of the way to
      // the sky and stops being blue, which is exactly the failure the
      // landmark material exists to fix — and for the same reason: this is a
      // thing the walk is meant to see.
      fogScale: 0.6,
    });
    const speck = new BufferGeometry();
    speck.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
    speck.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    speck.setAttribute('color', new BufferAttribute(new Float32Array(9), 3));
    this.waterSample = this.waterMesh(speck, 'water-sample');
    this.waterSample.frustumCulled = false;
  }

  /** A tree material per species: they need different sway characteristics. */
  private treeMaterial(kind: string): ShaderMaterial {
    let material = this.trunkMaterials.get(kind);
    if (!material) {
      material = createFoliageMaterial(this.globals, {
        color: 0xffffff,
        colorVariant: 0xd9d07e,
        grain: 0.5,
        grainScale: 0.4,
        // A willow's fronds are long and light and move a great deal; a
        // conifer's are short and stiff and barely move at all. Using one
        // sway figure for both was the first version and made the whole
        // wood breathe in unison like a single animated object.
        sway: kind === 'willow' ? 0.42 : kind === 'conifer' ? 0.1 : 0.2,
        swaySpeed: kind === 'willow' ? 0.75 : 1.15,
        matterAttribute: true,
        swayAttribute: true,
        vertexColors: true,
        // Every tree brings its own normals: facets on the trunk, a soft crown.
        flatShading: false,
        fill: LEAF_FILL,
        rim: 0.2,
        baseShade: 0.28,
        baseShadeHeight: 1.4,
        shadowDepth: 0.42,
      });
      this.trunkMaterials.set(kind, material);
    }
    return material;
  }

  /** Leave the ground tonight's camp stands on bare, and the way to it open to the eye. */
  private keepCampClear(festival: boolean): void {
    const stop = this.road.stops.find(({ kind }) => kind === 'campfire');
    if (!stop) return;
    const at = sampleRoad(this.road, stop.s);
    const layout = campfireLayout(stop.seed, at.heading);
    const { fire, extent } = layout;
    this.camp = { s: stop.s, u: roadOffset(fire.x, fire.z, at.heading), x: at.x, z: roadZ(at), layout };
    // Centred on the fire, not the anchor: it burns six metres or so off the road.
    this.clearings.push({ x: at.x + fire.x, z: roadZ(at) + fire.z, radius: extent + CAMP_BARE_M });
    if (festival) {
      const centre = festivalCentre(layout);
      this.clearings.push({ x: at.x + centre.x, z: roadZ(at) + centre.z, radius: FESTIVAL_BARE_M });
    }
  }

  /** Would a tree here hide the camp's fire, or a busk's banner (M117), from the road up to it? */
  private hidesStop(s: number, u: number): boolean {
    if (this.camp !== null && hidesFire(this.camp.u, s - this.camp.s, u)) return true;
    return this.dressings.some((site) => site.shape === 'pitch' && hidesFire(site.u, s - site.s, u));
  }

  /** The bare ground off the lane at a world point, or null on the river's bank and in it. */
  private dryGround(x: number, z: number): number | null {
    const lane = sampleRoad(this.road, z);
    const u = (x - lane.x) * Math.cos(lane.heading);
    const river = this.riverAt(z);
    if (river.strength > 0 && riverDistance(river, u) < river.half + RIVER_BANK_M) return null;
    return riverShape(river, u, terrainHeight(this.road, x, z));
  }

  /**
   * Lie a long thing (it runs `length` along its own x from `pos`) on the ground by
   * both its ends (M187, run 608). The slope at one end says nothing of the ground
   * four metres on: tilted by that alone, one log in twenty hung 14 cm or more off it.
   * Then it is let down until nothing under it is bare. False where it would reach over the
   * river's bank, or by the bridge, where the drawn ground is too coarse to lie on.
   */
  private lieAlong(quat: Quaternion, pos: Vector3, turn: number, length: number): boolean {
    const [dx, dz] = [Math.cos(turn), -Math.sin(turn)];
    if (this.nearBridge(pos.z)) return false;
    const heights: number[] = [];
    for (const k of LIE_AT) {
      const height = this.dryGround(pos.x + dx * length * k, pos.z + dz * length * k);
      if (height === null) return false;
      heights.push(height);
    }
    const slope = clamp((heights[heights.length - 1] - heights[0]) / length, -BEDDED_MAX_SLOPE, BEDDED_MAX_SLOPE);
    let gap = 0;
    LIE_AT.forEach((k, i) => (gap = Math.max(gap, heights[0] + slope * length * k - heights[i])));
    pos.y = heights[0] - gap - LIE_SUNK_M;
    this.scratchNormal.set(-dx * slope, 1, -dz * slope).normalize();
    quat.premultiply(this.scratchTilt.setFromUnitVectors(this.upAxis, this.scratchNormal));
    return true;
  }

  /**
   * Tilt an instance's rotation from "up" to the ground's own normal.
   *
   * Two details worth stating, because both were choices.
   *
   * The normal comes from `terrainHeight` by central difference at the same
   * one-metre step the terrain ribbon's own normals use. That is not an
   * approximation of the mesh, it *is* what the mesh is shaded by, so a log
   * lying here is lit as though it belongs to the ground under it rather
   * than to a slightly different surface.
   *
   * And the tilt is capped. The bank the road cuts reaches 32 degrees at its
   * very worst, and while a trunk really does lie at whatever angle it fell
   * on, past about a third of a right angle a low-poly log stops reading as
   * lying and starts reading as sliding. The cap costs nothing on the ground
   * that actually exists — the 95th percentile is 19 degrees — and bounds
   * what happens if the landform is ever made wilder than it is today.
   */
  private bedInGround(quat: Quaternion, x: number, z: number): void {
    const { dx: dhdx, dz: dhdz } = terrainSlope(this.road, x, z, this.scratchSlope);
    const slope = Math.hypot(dhdx, dhdz);
    if (slope < 1e-4) return;
    const capped = Math.min(slope, BEDDED_MAX_SLOPE);
    const k = capped / slope;
    this.scratchNormal.set(-dhdx * k, 1, -dhdz * k).normalize();
    this.scratchTilt.setFromUnitVectors(this.upAxis, this.scratchNormal);
    quat.premultiply(this.scratchTilt);
  }

  /**
   * The river's cross-section at `s`, memoised per whole metre.
   *
   * The cache is bounded by the road's own length in the ordinary case and
   * cleared rather than grown if a session ever walks far enough past it to
   * matter; a profile is six numbers, so a day's road is a few tens of
   * kilobytes.
   */
  riverAt(s: number): RiverProfile {
    // Finer where it slants: a metre along is two across there.
    const key = this.nearBridge(s) ? Math.round(s * 8) / 8 : Math.round(s);
    const cached = this.riverProfiles.get(key);
    if (cached) return cached;
    if (this.riverProfiles.size > 8192) this.riverProfiles.clear();
    const profile = this.buildRiverProfile(key);
    this.riverProfiles.set(key, profile);
    return profile;
  }

  private buildRiverProfile(s: number): RiverProfile {
    const off = this.bridgeS === null ? Infinity : s - this.bridgeS;
    // 1 under the bridge, 0 from forty metres either way.
    const under = 1 - smoothstep(6, 40, Math.abs(off));
    const open =
      RIVER_HALF_M + RIVER_HALF_VARY_M * fbm1D(this.riverWidthSeed, s / RIVER_WIDTH_WAVELENGTH_M, 2);
    const half = open + (RIVER_UNDER_HALF_M - open) * under;
    const reach = half + RIVER_BANK_M + RIVER_SKIRT_M;
    // One side of the lane before the bridge and the other after it.
    const swing = this.bridgeS === null ? 1 : -Math.tanh(off / RIVER_SWING_M);
    const side = Math.sign(this.riverSide * swing);
    // It bends in behind whoever is met beside it, or a rise in the field hides it.
    let near = 0;
    if (side < 0) for (const at of this.riverMeetings) near = Math.max(near, 1 - smoothstep(12, 65, Math.abs(s - at)));
    // And round a house on its bank, or the spot where a view's mill stands.
    let clear = RIVER_ROAD_CLEARANCE_M;
    for (const house of this.riverGoesRound) {
      if (Math.sign(house.u) !== side) continue;
      const beside = 1 - smoothstep(6, 40, Math.abs(s - house.s));
      const past = Math.abs(house.u) + RIVER_HOUSE_CLEARANCE_M - RIVER_ROAD_CLEARANCE_M;
      clear = Math.max(clear, RIVER_ROAD_CLEARANCE_M + past * beside);
    }
    const wander = RIVER_COURSE_M + RIVER_MEANDER_M * fbm1D(this.riverCourseSeed, s / RIVER_MEANDER_WAVELENGTH_M, 2);
    // The clamp, not a hope: see RIVER_ROAD_CLEARANCE_M.
    const magnitude = Math.max(reach + clear, wander + (reach + RIVER_ROAD_CLEARANCE_M - wander) * near);
    const u = magnitude * this.riverSide * swing;
    const slant =
      this.bridgeS === null ? 0 : (-magnitude * this.riverSide * (1 - swing * swing)) / RIVER_SWING_M;
    const strength = this.riverStrengthAt(s);
    let surfaceY = this.riverLevelAt(s, u) - RIVER_SURFACE_DROP_M;
    // Lower toward the bridge, so there is air under the planks.
    const lower = 1 - smoothstep(16, 75, Math.abs(off));
    if (lower > 0) surfaceY += (this.bridgeWaterY - surfaceY) * lower;
    return {
      u,
      slant,
      square: 1 / Math.sqrt(1 + slant * slant),
      lane: 1 - smoothstep(16, 24, Math.abs(off)),
      half,
      strength,
      reach,
      surfaceY,
      bedY: surfaceY - RIVER_DEPTH_M,
      crestY: surfaceY + RIVER_FREEBOARD_M,
    };
  }

  /** How far from the lane's middle somebody can be at `s` without leaving a bridge. */
  laneRoomAt(s: number): number {
    return this.bridgeS === null ? Infinity : laneRoom(s - this.bridgeS);
  }

  /** Which side of the picture a view's building is on while it stands ahead of `s`, or null. */
  viewSideAt(s: number): 'left' | 'right' | null {
    return viewSide(this.road, this.viewPlaces, s);
  }

  /** How loud the river is to somebody at `s`, 0..1. */
  riverHeardAt(s: number): number {
    return riverHeard(this.riverStrengthAt(s), this.bridgeS === null ? Infinity : s - this.bridgeS);
  }

  onPlanksAt(s: number): boolean {
    return this.bridgeS !== null && onPlanks(s - this.bridgeS);
  }

  /** What is there to see at a place: the ground with the river cut into it, or the water over that. */
  drawnHeight(s: number, u: number): number {
    const x = sampleRoad(this.road, s).x + u;
    const river = this.riverAt(s);
    const ground = riverShape(river, u, roadSurfaceHeight(this.road, x, s));
    return river.strength > 0 && riverDistance(river, u) < river.reach ? Math.max(ground, river.surfaceY) : ground;
  }

  private nearBridge(s: number): boolean {
    return this.bridgeS !== null && Math.abs(s - this.bridgeS) < 45;
  }

  /** Rows of ground in a chunk: three times as many where the river cuts across them. */
  private rowsIn(index: number): number {
    const middle = (index + 0.5) * CHUNK_LENGTH;
    const crossed = this.bridgeS !== null && Math.abs(middle - this.bridgeS) < CHUNK_LENGTH / 2 + 18;
    return crossed ? (ALONG_SAMPLES - 1) * 3 + 1 : ALONG_SAMPLES;
  }

  private buildBridge(index: number): InstancedMesh[] {
    const s = this.bridgeS;
    if (s === null || Math.floor(s / CHUNK_LENGTH) !== index) return [];
    this.bridgeShape ??= bridgeGeometry(this.road, s);
    const { x, y } = sampleRoad(this.road, s);
    const mesh = this.standOne(this.bridgeShape, this.houseMaterial, `bridge-${index}`, { x, y, z: s });
    mesh.castShadow = this.castShadows;
    mesh.receiveShadow = this.castShadows;
    return [mesh];
  }

  /**
   * How much river there is at `s`. It comes in over the last `RIVER_FADE_M` of the
   * land before, so it is whole where its own begins: somebody is met on that very
   * metre, and a heron stood there in a dry field (M135, run 566). It goes out
   * inside its own land, where whoever is met belongs to the land ahead.
   *
   * The road's very first band does not fade in. A player opens the game at
   * `s = 0` and the whole point of the item this builds is that the riverside
   * has a river; starting them fifty-five metres short of one to satisfy a
   * symmetry nobody can see would be the wrong trade.
   */
  private riverStrengthAt(s: number): number {
    const band = this.road.bands.find((b) => b.biomeId === 'riverside' && s >= b.startS - RIVER_FADE_M && s < b.endS);
    if (!band) return 0;
    const arriving = band.startS <= 0 ? 1 : smoothstep(-RIVER_FADE_M, 0, s - band.startS);
    const leaving = smoothstep(0, RIVER_FADE_M, band.endS - s);
    // Whole under its bridge, however near the land's edge that is.
    const under = this.bridgeS === null ? 0 : 1 - smoothstep(20, 44, Math.abs(s - this.bridgeS));
    return Math.max(Math.min(arriving, leaving), under);
  }

  /**
   * The water's level: the ground along the river's own course, averaged over
   * `RIVER_LEVEL_SPAN_M`.
   *
   * Averaging is the whole of it. `core/road`'s height field is a landform
   * (330 m and 205 m) plus two bump octaves at 52 m and 31 m, and it is the
   * bumps that would make a "level" surface visibly climb and fall along its
   * own length. Five stations spanning ~96 m sit close enough to a whole
   * period of both bumps to cancel most of them while leaving the landform
   * almost untouched — so the surface still follows the valley, which is what
   * a river does, and is flat across anything one frame can see.
   */
  private riverLevelAt(s: number, u: number): number {
    let sum = 0;
    for (let k = -2; k <= 2; k++) {
      const sample = sampleRoad(this.road, s + (k * RIVER_LEVEL_SPAN_M) / 4, this.riverScratch);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      sum += terrainHeight(this.road, sample.x + nx * u, roadZ(sample) + nz * u);
    }
    return sum / 5;
  }

  private inClearing(x: number, z: number): boolean {
    for (const c of this.clearings) {
      const dx = x - c.x;
      const dz = z - c.z;
      if (dx * dx + dz * dz < c.radius * c.radius) return true;
    }
    return false;
  }

  /**
   * Stream chunks so the window is centred on the bard's distance `s`.
   *
   * `deferFar` builds only the chunks within `BOOT_NEAR_RADIUS` of the bard
   * now and leaves the rest of the window to later calls, one per call,
   * nearest first. RoadStage's constructor asks for it: building the whole
   * window before the first frame was 0.65-0.75 s of a phone's boot (run
   * 344's marks), and the far chunks are fog-deep when they land. Every
   * other caller (a walk crossing a boundary, a pose, a restored camp) gets
   * the eager build it always had, so a posed frame is still complete the
   * moment it is posed.
   */
  update(s: number, deferFar = false, catchingUp = false): void {
    const centre = Math.floor(s / CHUNK_LENGTH);
    let built = false;
    if (centre !== this.lastCentre) {
      this.lastCentre = centre;

      const first = centre - this.behind;
      const last = centre + this.ahead;

      for (const [index, chunk] of this.chunks) {
        if (index < first || index > last) {
          this.disposeChunk(chunk);
          this.chunks.delete(index);
        }
      }

      this.window = chunkWindow(centre, this.ahead, this.behind, this.road.lengthM);
      this.windowIncomplete = false;
      for (const i of this.window) {
        if (this.chunks.has(i)) continue;
        if (deferFar && Math.abs(i - centre) > BOOT_NEAR_RADIUS) {
          this.windowIncomplete = true;
          continue;
        }
        this.chunks.set(i, this.buildChunk(i, centre));
      }
      built = true;

      // Anything that has come close enough to deserve more than it was born
      // with. Only gains are queued: a chunk falling behind keeps whatever
      // detail it has, because throwing detail away costs exactly as much as
      // building it and buys nothing the player is looking at.
      this.pending.length = 0;
      for (const [index, chunk] of this.chunks) {
        const wanted = detailAt(Math.abs(index - centre) * CHUNK_LENGTH);
        if ((wanted & ~chunk.detail) !== 0) this.pending.push(index);
      }
      this.pending.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre));
    }

    // One per frame, nearest first. Crossing a chunk boundary can promote
    // three chunks at once, and building three chunks of meadow grass in the
    // same frame is a visible stall on a phone; spread over three frames it
    // is three ordinary chunk builds, which the walk already does. A
    // deferred boot's missing chunks go first, one per later call (never in
    // the deferring call itself): a hole in the window matters more than a
    // nearer chunk's grass.
    //
    // `update` runs once a step, and a phone at 20 frames a second takes three steps
    // a frame: until run 564 it therefore did three of these in one frame, on top of
    // the chunk the crossing itself built. So grass waits for a frame with room.
    if (built || this.fillOne(centre) || catchingUp) return;
    this.promoteOne(centre);
  }

  /**
   * Water is a shader program of its own, and no river is near the opening. This
   * speck of it is drawn, unseen, soon after the first notes, so that a phone
   * does not stop to build the program when the first river comes into view.
   */
  readonly waterSample: InstancedMesh;
  /** Everything that waits for the first notes is in. The tools wait for it. */
  waterReady = false;

  /** 0 is not yet, and at 1 it has been drawn and is put away. */
  warmWater(amount: number): void {
    this.waterReady = amount >= 1;
    if (amount > 0 && amount < 1) this.group.add(this.waterSample);
    else this.waterSample.removeFromParent();
  }

  /** Build one missing window chunk, if any. True when it built one. */
  private fillOne(centre: number): boolean {
    if (!this.windowIncomplete) return false;
    const index = nextMissingChunk(this.window, (i) => this.chunks.has(i), centre);
    if (index === undefined) {
      this.windowIncomplete = false;
      return false;
    }
    this.chunks.set(index, this.buildChunk(index, centre));
    return true;
  }

  private promoteOne(centre: number): void {
    while (this.pending.length > 0) {
      const index = this.pending.shift() as number;
      const chunk = this.chunks.get(index);
      if (!chunk) continue;
      this.disposeChunk(chunk);
      this.chunks.set(index, this.buildChunk(index, centre));
      return;
    }
  }

  private buildChunk(index: number, centreIndex: number): Chunk {
    const group = new Group();
    group.name = `chunk-${index}`;
    const meshes: Array<Mesh | InstancedMesh> = [];

    const terrain = this.buildTerrain(index);
    group.add(terrain);
    meshes.push(terrain);

    const distanceChunks = Math.abs(index - centreIndex);
    const distanceM = distanceChunks * CHUNK_LENGTH;

    // Resolved once and handed down, because every scatter kind and the
    // trees all have to keep out of the same patches of ground.
    const landmarks = this.landmarksNear(index);

    // Before the scatter, because the reeds on its banks are placed from the
    // same profile and it is the one thing in the chunk they all defer to.
    const river = this.buildRiverSurface(index);
    if (river) {
      group.add(river);
      meshes.push(river);
    }

    // Resolved once and handed to every kind's own build, exactly like
    // `landmarks` above — the site and which of rock/shrub/log stands there
    // don't depend on which kind's `buildScatter` call is asking.
    const largeFormAnchor = this.chooseLargeFormAnchor(index, landmarks);

    for (const kind of SCATTER_KINDS) {
      if (distanceM > kind.lodRange) continue;
      for (const mesh of this.buildScatter(index, kind, landmarks, largeFormAnchor)) {
        meshes.push(mesh);
        group.add(mesh);
      }
    }

    for (const treeMesh of this.buildTrees(index, landmarks)) {
      group.add(treeMesh);
      meshes.push(treeMesh);
    }

    for (const landmark of this.landmarksInChunk(index)) {
      const mesh = this.raiseLandmark(landmark);
      group.add(mesh);
      meshes.push(mesh);
    }

    for (const mesh of [...this.buildCottages(index), ...this.buildViewPlace(index), ...this.buildBridge(index)]) {
      group.add(mesh);
      meshes.push(mesh);
    }

    // Last, and at full detail whatever the chunk's LOD: a marker exists to
    // be seen from four hundred metres, so the one place it must not be
    // thinned is the distance it is for.
    for (const site of this.dressings) {
      if (Math.floor(site.z / CHUNK_LENGTH) !== index) continue;
      for (const mesh of this.dressStop(site)) {
        group.add(mesh);
        meshes.push(mesh);
      }
    }

    this.group.add(group);
    return { index, group, meshes, detail: detailAt(distanceM) };
  }

  /**
   * One chunk of ground.
   *
   * Vertex colours carry the biome (blended across band boundaries so a
   * transition is a gradual change of green rather than a seam) and the road
   * surface (blended out through the shoulder). Carrying the road in vertex
   * colour rather than in a second mesh is what keeps it from z-fighting the
   * ground it is lying on, which is the classic way this goes wrong.
   *
   * What vertex colour deliberately no longer carries is the meadow's
   * *drift* — the patchiness, the bleached ground, the damp in the ruts.
   * Every one of those is a clamped ramp, and a clamp sampled every few
   * metres and interpolated across quads up to fifteen metres wide came out
   * as a crease along the mesh's triangulation, which read as a hard-edged
   * tonal wedge lying across the field with nothing under it. It is now two
   * extra attributes — the dark and pale ends of the ground palette here —
   * and world-space noise in the fragment shader. What is left in vertex
   * colour varies over a hundred metres or more, which no tessellation this
   * mesh will ever have can turn into an edge.
   */
  private buildTerrain(index: number): Mesh {
    const s0 = index * CHUNK_LENGTH;
    const rows = this.rowsIn(index);
    // Every row grows the same number of extra columns around the river's
    // centreline, whether or not there is a river there. Constant, because the
    // index buffer is built once for the whole chunk; a pure function of `s`,
    // because two neighbouring chunks share a row and would otherwise tear.
    const cols = ACROSS_SAMPLES + RIVER_COLUMN_STOPS * 2 - 1;
    const vertexCount = rows * cols;

    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const toneLo = new Float32Array(vertexCount * 3);
    // The fourth number is how much of a wood stands over this ground.
    const toneHi = new Float32Array(vertexCount * 4);
    /** `d(rut drop)/du` per vertex, and the road's lateral direction per row. */
    const lateralSlope = new Float32Array(vertexCount);
    const rowNx = new Float32Array(rows);
    const rowNz = new Float32Array(rows);
    const rowX = new Float64Array(rows);
    const rowZ = new Float64Array(rows);
    const rowRiver: RiverProfile[] = [];
    /** Which lateral offset each vertex was built at, for the normal pass. */
    const rowOffsets = new Float64Array(vertexCount);
    const merged = new Float64Array(cols);

    for (let r = 0; r < rows; r++) {
      // Overlap the last row of one chunk with the first of the next by
      // sampling the full CHUNK_LENGTH inclusive, or a hairline crack of
      // background shows through at every chunk boundary.
      const s = s0 + (r / (rows - 1)) * CHUNK_LENGTH;
      const sample = sampleRoad(this.road, s);
      // The road's normal on the XZ plane. heading is the tangent angle, so
      // the normal is that rotated a quarter turn.
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      rowNx[r] = nx;
      rowNz[r] = nz;

      const palette = paletteFor(biomeAt(this.road, s));
      // Blend toward the neighbouring band's palette across the boundary.
      const blendPalette = paletteFor(biomeAt(this.road, s + 30));
      const bandBlend = this.bandBlendAt(s);

      const grassA = mixColor(palette.grass, blendPalette.grass, bandBlend);
      const grassB = mixColor(palette.grassVariant, blendPalette.grassVariant, bandBlend);
      const shadeColor = mixColor(palette.grassShade, blendPalette.grassShade, bandBlend);
      const dryColor = mixColor(palette.grassDry, blendPalette.grassDry, bandBlend);
      const roadColor = mixColor(palette.road, blendPalette.road, bandBlend);
      const bankColor = mixColor(palette.bank, blendPalette.bank, bandBlend);
      /*
       * The travelled earth changes colour along its length (task 166's
       * noon piece, run 87). The meadow has carried a ~170 m tonal drift
       * since the tone-field work, but the road — half the picture in
       * every walking frame — was one flat swatch of `palette.road` from
       * first metre to last, which is wave 10's loudest colour fault:
       * "the largest area of every frame is one unmodulated hue". The
       * reference's dirt path runs rust into ochre into sienna within a
       * single stretch. Same mechanism as `meadowAt`'s broad term: slow
       * sines of s (~200 m and ~80 m — both several mesh rows per cycle,
       * so linear interpolation between rows cannot kink), drifting the
       * track's base between the palette's own silt (`bank`, the warm
       * rust end) and its sun-baked pale end (`grassDry`, held at the
       * same short reach the lo/hi note below keeps, so the road never
       * meets the meadow at equal value and stops reading as a road).
       * Two independent zero-corner drifts rather than one branched one —
       * the crease lesson in `meadowAt`'s own comment.
       */
      const warmDrift = 0.5 + 0.5 * Math.sin(s * 0.031 + 1.3);
      const paleDrift = 0.5 + 0.5 * Math.sin(s * 0.077 + 4.2);
      const roadBase = mixColor(
        mixColor(roadColor, bankColor, warmDrift * 0.3),
        dryColor,
        paleDrift * 0.2,
      );
      const wood = woodOver(palette.id, blendPalette.id, bandBlend);
      const laneY = sample.y;

      const river = this.riverAt(s);
      rowRiver.push(river);
      rowX[r] = sample.x;
      rowZ[r] = roadZ(sample);
      riverColumnDistances(river, this.riverColumns);
      mergeRiverColumns(river, this.riverColumns, merged);

      /**
       * The meadow's base tone at a point: the slow drift, plus the landform.
       *
       * Everything here has to survive being sampled at the mesh's spacing
       * and linearly interpolated between, which rules out anything with a
       * kink in it. What is left is one sine at about a 170 m wavelength —
       * curved so gently that a fifteen-metre quad across it is a straight
       * line anyway — and the height term, which is what puts colour on the
       * landform itself so a rise a hundred metres off is dry and pale and
       * the hollow beside it is deep and cool.
       *
       * The height term is written as a pair of smoothsteps meeting at the
       * lane's own height rather than as the more obvious `rise > 0 ? … : …`.
       * Both are continuous, but the branch has a corner in it at the point
       * where half the ground in an open frame happens to sit, and a corner
       * is precisely what comes back as a crease. Two smoothsteps meet with
       * zero slope on both sides, so the seam has nothing to show.
       */
      const meadowAt = (mx: number, mz: number, my: number): number => {
        // Centred well below halfway on purpose: `grassVariant` is the pale
        // end of the pair and the drift in the shader reaches for a paler
        // tone still, so a meadow that sits at the midpoint of these two
        // comes out as straw everywhere and the road loses its value break
        // against the field it crosses.
        const broad =
          0.3 +
          0.22 * Math.sin(mx * 0.038 + mz * 0.027 + 2.1) +
          0.15 * Math.sin(mx * 0.071 - mz * 0.059 + 4.7);
        let color = mixColor(grassA, grassB, broad);
        // Divided by a long enough span that a field which simply slopes
        // away from the road does not come out uniformly dry, and passed
        // through a saturating map so that a cliff and a bank differ only
        // in degree.
        const rise = (my - laneY) / 14;
        const k = 0.5 + 0.5 * (rise / (1 + Math.abs(rise)));
        color = mixColor(color, dryColor, smoothstep(0.5, 1, k) * 0.42);
        color = mixColor(color, shadeColor, smoothstep(0.5, 0, k) * 0.5);
        return color;
      };

      for (let c = 0; c < cols; c++) {
        const u = merged[c];
        const x = sample.x + nx * u;
        const z = roadZ(sample) + nz * u;
        // The rut and the river channel are both cut into the graded surface
        // rather than into `terrainHeight`, which stays the one authority on
        // where the ground is: the bard's footing, the camera's clearance and
        // every prop in the world are placed by it. Everything that stands
        // *in* the rut band is placed through `roadSurfaceAt` instead, and
        // everything in the channel through `riverShape` — see `buildScatter`.
        const riverD = riverDistance(river, u);
        const y = riverShape(river, u, terrainHeight(this.road, x, z)) + rutDrop(u);

        const i = (r * cols + c) * 3;
        positions[i] = x;
        positions[i + 1] = y;
        positions[i + 2] = z;
        // Kept for the normal pass below, where the rut has to be added
        // analytically because the pass's own step is wider than the rut.
        lateralSlope[r * cols + c] = rutSlope(u);
        rowOffsets[r * cols + c] = u;

        const absU = Math.abs(u);

        // The packed earth's own base, before the road's structure is drawn
        // on it. Split out so the shoulder has something to blend toward.
        const trackAt = (): number => {
          let track = roadBase;
          // Two wheel ruts, darker and slightly sunken-looking. The road
          // reads as travelled rather than paved because of these, and
          // there is now a vertex sitting exactly on each one.
          // Deepened along with the narrowing. The ruts are the only thing
          // giving the carriageway any structure at all in a close frame,
          // and at the old strength they were invisible under a low sun.
          // Deepened again (0.46 -> 0.58) on 2026-07-31: the carriageway fills
          // the near half of every walking frame, so its ruts are the largest
          // dark mark available in the one part of the picture that most needs
          // one — and they are structure rather than speckle, which is the
          // whole distinction the grass work in this file rests on.
          const rut = Math.abs(absU - RUT_CENTRE);
          if (rut < RUT_HALF) track = mixColor(track, 0x2a1d12, RUT_SHADE * (1 - rut / RUT_HALF));
          // Grass down the middle, where no wheel goes.
          if (absU < RUT_CENTRE) {
            track = mixColor(track, meadowAt(x, z, y), CROWN_GREEN * smoothstep(CROWN_EDGE, CROWN_GRASS, absU));
          }
          return track;
        };

        let color: number;
        // The dark and pale ends the fragment shader is allowed to drift to.
        // For the meadow they are the palette's own two outer tones; for the
        // road they are wet earth and sun-baked dust, pulled back toward the
        // surface's own colour so a track stays a track. The pale end is
        // kept well short of `grassDry` — at the full tone the bleached
        // patches met the field either side of the lane at the same value
        // and the road stopped reading as a road.
        let lo: number;
        let hi: number;
        if (absU <= ROAD_HALF_WIDTH) {
          color = trackAt();
          lo = mixColor(color, 0x36291c, 0.64);
          hi = mixColor(color, dryColor, 0.3);
        } else if (absU <= SHOULDER) {
          const t = (absU - ROAD_HALF_WIDTH) / (SHOULDER - ROAD_HALF_WIDTH);
          // Task 143: the shoulder used to spend its whole 1.2 m committing
          // gradually to meadow (`t * t` from the road edge onward), which
          // is exactly the soft splat blend art-quality.md's adamgryu note
          // flags — "winner-take-all... kills the soft road edge". Held at
          // track through the two intermediate columns (2.1, 2.5) and
          // concentrated into the final 0.4 m instead: still zero slope at
          // both ends (no new crease), but the carriageway now reads as
          // ending at a place rather than dissolving into the field.
          const w = smoothstep(0.55, 1, t);
          const meadow = meadowAt(x, z, y);
          const track = trackAt();
          color = mixColor(track, meadow, w);
          lo = mixColor(mixColor(track, 0x36291c, 0.64), shadeColor, w);
          hi = mixColor(mixColor(track, dryColor, 0.3), dryColor, w);
        } else {
          color = meadowAt(x, z, y);
          lo = shadeColor;
          hi = dryColor;
        }

        /*
         * The bank is a different material from the meadow it interrupts.
         *
         * Without this the channel is a green trench with blue in the bottom,
         * and a river drawn on grass reads as a ribbon of paint. Silt is what
         * actually lines a watercourse, and the value break between a warm
         * pale bank and the cool greens either side of it is what makes the
         * waterline a real edge rather than a change of tint. Weighted to the
         * bed and the lower bank and gone by the outside of the skirt, so
         * there is no line where the mud stops.
         */
        if (river.strength > 0 && riverD < river.reach) {
          // Held at full strength across the bed and the bank and gone a third
          // of the way up the skirt, rather than fading from the water's edge
          // outward. Faded from the edge, the silt was already half meadow by
          // the time it reached the waterline — which is the one place it has
          // to be unambiguous, because that line is the whole read.
          const wet =
            (1 -
              smoothstep(
                river.half + RIVER_BANK_M,
                river.half + RIVER_BANK_M + RIVER_SKIRT_M * 0.75,
                riverD,
              )) *
            river.strength;
          color = mixColor(color, bankColor, wet * 0.92);
          lo = mixColor(lo, mixColor(bankColor, shadeColor, 0.45), wet * 0.92);
          hi = mixColor(hi, mixColor(bankColor, dryColor, 0.4), wet * 0.92);
        }

        writeLinear(colors, i, color);
        writeLinear(toneLo, i, lo);
        writeLinear(toneHi, (i / 3) * 4, hi);
        toneHi[(i / 3) * 4 + 3] = wood;
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('aToneLo', new BufferAttribute(toneLo, 3));
    geometry.setAttribute('aToneHi', new BufferAttribute(toneHi, 4));
    geometry.setIndex(new BufferAttribute(ribbonIndex(rows, cols), 1));

    /*
     * Normals from the landform, not from the mesh.
     *
     * `computeVertexNormals` averages the faces meeting at a vertex, so the
     * normal it produces depends on how far apart the ribbon's columns
     * happen to be. This ribbon's columns are deliberately non-uniform —
     * hand-placed near the road, a power curve beyond it — so the averaging
     * is lopsided exactly where the spacing changes fastest, and it tilts a
     * strip of ground along the verge by a degree or two. A degree or two is
     * nothing on a rock and everything on a surface lit by a low sun across
     * sixty metres: it came out as a hard-edged tonal wedge running from the
     * bard's feet to the vanishing point, in eight frames out of ten.
     *
     * That wedge was declared fixed twice, because both earlier diagnoses
     * were of real defects that were also there (clamped ramps baked into
     * vertex colour; an unsorted offset list folding two strips back on
     * themselves). It survived both, and the evidence that it was never a
     * shadow was available the whole time: it does not move when the sun
     * moves ninety degrees, and it persists with the shadow map disabled.
     *
     * Sampling `terrainHeight` by central difference makes the normal a
     * property of the ground itself. Same answer at any mesh density, so the
     * whole class of defect goes rather than this instance of it. It was most
     * of what a chunk cost until `terrainSlope` (run 565).
     */
    const normals = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      const x = positions[i * 3];
      const z = positions[i * 3 + 2];
      // Gradient of the height field. The normal is (-dh/dx, 1, -dh/dz),
      // normalised — the standard result for a heightfield, and the reason
      // a flat plain gives exactly (0, 1, 0) however the ribbon is cut.
      //
      // The rut cannot come through this difference and must not be asked
      // to: the step is a metre and the whole rut is 0.84 m across, so a
      // central difference straddles it and reports the flat ground on
      // either side. Its slope is added analytically instead — the drop is a
      // function of the lateral offset alone, so its gradient is
      // `d(drop)/du` pointed along the road's own lateral direction.
      const row = Math.floor(i / cols);
      /*
       * The channel cannot come through the difference above either, and for
       * the opposite reason to the rut: it is eighteen metres across against a
       * one-metre step, so the step resolves it perfectly well — but the carve
       * is not *in* `terrainHeight` at all, by the design decision at the top
       * of this file. So its own lateral gradient is differenced separately,
       * at a step short enough to sit inside the bank, and added along the
       * road's lateral direction exactly as the rut's is. Only the vertices
       * the channel actually reaches pay for it.
       */
      const river = rowRiver[row];
      let riverSlope = 0;
      const u = rowOffsets[i];
      if (river.strength > 0 && riverDistance(river, u) < river.reach) {
        const step = 0.4;
        const nx = rowNx[row];
        const nz = rowNz[row];
        let carved = 0;
        let natural = 0;
        for (const dir of [-1, 1]) {
          const uu = u + dir * step;
          const raw = terrainHeight(this.road, rowX[row] + nx * uu, rowZ[row] + nz * uu);
          natural += dir * raw;
          carved += dir * riverShape(river, uu, raw);
        }
        riverSlope = (carved - natural) / (2 * step);
      }
      const slope = lateralSlope[i] + riverSlope;
      // Where the river slants, its banks face along the lane as well as across it.
      const along = -riverSlope * river.slant;
      const lean = terrainSlope(this.road, x, z, this.scratchSlope);
      const dhdx =
        lean.dx +
        slope * rowNx[row] - along * rowNz[row];
      const dhdz =
        lean.dz +
        slope * rowNz[row] + along * rowNx[row];
      const inv = 1 / Math.sqrt(dhdx * dhdx + 1 + dhdz * dhdz);
      normals[i * 3] = -dhdx * inv;
      normals[i * 3 + 1] = inv;
      normals[i * 3 + 2] = -dhdz * inv;
    }
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    geometry.computeBoundingSphere();

    const mesh = new Mesh(geometry, this.terrainMaterial);
    mesh.receiveShadow = this.castShadows;
    mesh.name = `terrain-${index}`;
    return mesh;
  }

  /**
   * Where the open water ends on one side of the channel: the first place,
   * going outward, that the carved ground rises through the surface.
   *
   * Found by walking out rather than by solving the profile, and that is the
   * point. The bank's own shape is analytic and could be inverted, but the
   * ground it is blended into is not — a bank that runs into a natural rise
   * meets the water sooner on that side than on the other, and a river whose
   * two edges are always the same distance from its centre is a canal. This
   * gives the waterline the irregularity for free, out of terrain the world
   * already has.
   */
  private waterEdge(
    profile: RiverProfile,
    sample: RoadSample,
    nx: number,
    nz: number,
    dir: number,
  ): number {
    if (profile.strength <= 0) return 0;
    const step = 0.5;
    for (let d = 0; d <= profile.reach; d += step) {
      const u = profile.u + (dir * d) / profile.square;
      const ground = riverShape(
        profile,
        u,
        terrainHeight(this.road, sample.x + nx * u, roadZ(sample) + nz * u),
      );
      if (ground >= profile.surfaceY) return Math.max(0, d - step * 0.5) / profile.square;
    }
    return profile.reach / profile.square;
  }

  /**
   * The river's surface for one chunk: one strip, level across every row.
   *
   * Two things are worth stating because both were choices.
   *
   * The strip is drawn *wider than the water actually is* — half a metre past
   * where the bank was found to rise through it — and the terrain is left to
   * hide the excess. A strip cut exactly to the waterline leaves a hairline of
   * dry bank showing wherever the mesh's own linear interpolation disagrees
   * with the search's step, all the way along both banks; overshooting into
   * ground that is already above the water costs nothing, because the depth
   * buffer resolves it, and it is the only version with no seam.
   *
   * And the surface's height is one number per row, not per vertex. That is
   * the entire definition of "level" here, and it is what makes this read as
   * water rather than as a blue-tinted piece of terrain: the ground under it
   * rolls, the surface does not, and the varying gap between them is what the
   * eye reads as depth.
   */
  private buildRiverSurface(index: number): InstancedMesh | null {
    const s0 = index * CHUNK_LENGTH;
    // Cheap gate first: three probes across the chunk, so a forest chunk pays
    // three band lookups instead of a thousand height samples.
    if (
      this.riverStrengthAt(s0) <= 0 &&
      this.riverStrengthAt(s0 + CHUNK_LENGTH / 2) <= 0 &&
      this.riverStrengthAt(s0 + CHUNK_LENGTH) <= 0
    ) {
      return null;
    }

    const rows = this.rowsIn(index);
    const cols = RIVER_SURFACE_COLS;
    const count = rows * cols;
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    let open = false;

    for (let r = 0; r < rows; r++) {
      const s = s0 + (r / (rows - 1)) * CHUNK_LENGTH;
      const sample = sampleRoad(this.road, s);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      const river = this.riverAt(s);
      const inner = this.waterEdge(river, sample, nx, nz, -1);
      const outer = this.waterEdge(river, sample, nx, nz, 1);
      if (inner + outer > 0.9) open = true;
      const left = river.u - (inner + 0.5);
      const right = river.u + (outer + 0.5);

      for (let c = 0; c < cols; c++) {
        const t = c / (cols - 1);
        const u = left + t * (right - left);
        const i = (r * cols + c) * 3;
        positions[i] = sample.x + nx * u;
        positions[i + 1] = river.surfaceY;
        positions[i + 2] = roadZ(sample) + nz * u;
        // A level plane has one normal, and saying so is cheaper and steadier
        // than computing it: `computeVertexNormals` on a strip whose width
        // changes row to row would tilt the ends of every row a little.
        normals[i] = 0;
        normals[i + 1] = 1;
        normals[i + 2] = 0;
      }
    }
    if (!open) return null;

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    // Black: all a river shows is its mirror. Its palette colour under that was
    // tried in run 484, and washed the ripples and the depth out of it.
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3), 3));
    const indices: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        indices.push(a, d, b, b, d, e);
      }
    }
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();

    return this.waterMesh(geometry, `river-${index}`);
  }

  /** All water is made here, so that `waterSample` is the river's own program. */
  private waterMesh(geometry: BufferGeometry, name: string): InstancedMesh {
    const mesh = new InstancedMesh(geometry, this.waterMaterial, 1);
    mesh.setMatrixAt(0, new Matrix4());
    mesh.setColorAt(0, new Color(1, 1, 1));
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = this.castShadows;
    return mesh;
  }

  /**
   * How far through a band transition `s` is, 0..1.
   *
   * Bands meet at a hard boundary in the data because a band *is* a range;
   * the softness is entirely a rendering decision, applied over the last
   * 40 m of a band so the ground has changed colour by the time the tree
   * species do.
   */
  private bandBlendAt(s: number): number {
    const band = this.road.bands.find((b) => s >= b.startS && s < b.endS);
    if (!band) return 0;
    const fade = 40;
    const remaining = band.endS - s;
    if (remaining >= fade) return 0;
    const t = 1 - remaining / fade;
    return t * t * (3 - 2 * t) * 0.5;
  }

  /**
   * One kind of scatter for one chunk, as one instanced mesh per silhouette.
   *
   * Placements are drawn first, in a single stream, and only then bucketed by
   * silhouette — the same shape `buildTrees` uses. Drawing per bucket instead
   * would make the *positions* depend on how many shapes a kind happens to
   * have, so adding a fifth grass would move every tuft in the world.
   */
  private buildScatter(
    index: number,
    kind: ScatterKind,
    landmarks: Landmark[],
    largeFormAnchor: LargeFormAnchor | null,
  ): InstancedMesh[] {
    const s0 = index * CHUNK_LENGTH;
    const rand = mulberry32(subSeed(this.road.seed, `scatter:${kind.key}:${index}`));
    const palette = paletteFor(biomeAt(this.road, s0 + CHUNK_LENGTH / 2));

    const zones = kind.zones ?? [[kind.clearance, kind.spread] as [number, number]];
    let bandWidth = 0;
    for (const zone of zones) bandWidth += zone[1] - zone[0];

    if (kind.riverBand) {
      // Same cheap gate the water surface uses: a kind that grows on a
      // riverbank costs nothing at all in the two bands that have no river.
      if (
        this.riverStrengthAt(s0) <= 0 &&
        this.riverStrengthAt(s0 + CHUNK_LENGTH / 2) <= 0 &&
        this.riverStrengthAt(s0 + CHUNK_LENGTH) <= 0
      ) {
        return [];
      }
      bandWidth = (kind.riverBand[1] - kind.riverBand[0]) * RIVER_BANK_M;
    }

    const area = CHUNK_LENGTH * bandWidth * 2;
    const count = Math.max(
      0,
      Math.round(area * kind.perSquareMetre * palette.density[kind.densityKey] * this.density),
    );
    const isAnchorKind = largeFormAnchor !== null && largeFormAnchor.kind === kind.key;
    if (count === 0 && !isAnchorKind) return [];

    const variants = Math.max(1, kind.variants ?? 1);
    const bias = kind.edgeBias ?? 1;
    const clump = kind.clump ?? 0;
    const patches = kind.patched ? PATCHES : 1;
    const buckets: Array<Array<{ matrix: Matrix4; color: number }>> = [];
    for (let b = 0; b < variants * patches; b++) buckets.push([]);

    // Clump state: where the current group is centred, which side and which
    // band it belongs to, and how many are left in it. A clump is a handful
    // of plants sharing one patch of ground, so members are jittered around
    // the centre rather than re-drawn from the whole band.
    let clumpS = 0;
    let clumpMagnitude = 0;
    let clumpSide = 1;
    let clumpZone = zones[0];
    let clumpScale = 1;
    let clumpDropped = false;
    let clumpRiver: RiverProfile | null = null;
    let remaining = 0;

    for (let i = 0; i < count; i++) {
      if (remaining <= 0) {
        clumpS = s0 + rand() * CHUNK_LENGTH;
        clumpSide = rand() < 0.5 ? -1 : 1;
        clumpZone = pickZone(rand, zones, bandWidth);
        const t = bias === 1 ? rand() : Math.pow(rand(), bias);
        clumpMagnitude = clumpZone[0] + t * (clumpZone[1] - clumpZone[0]);
        remaining = clump > 0 ? 1 + Math.floor(rand() * clump * 1.5) : 1;
        // One size per patch, on top of the per-plant variation below. A
        // clump whose members are drawn independently from the full range has
        // the same average size as its neighbours; one that is small all over
        // reads as younger, thinner ground, and that difference between
        // patches is a second axis of variation for one random draw.
        clumpScale = randRange(rand, 0.82, 1.16);
        clumpRiver = kind.riverBand ? this.riverAt(clumpS) : null;
        if (kind.riverBand) {
          const profile = clumpRiver as RiverProfile;
          clumpDropped = profile.strength <= 0.2;
          const lo = profile.half + kind.riverBand[0] * RIVER_BANK_M;
          const hi = profile.half + kind.riverBand[1] * RIVER_BANK_M;
          clumpMagnitude = lo + t * (hi - lo);
          clumpZone = [lo, hi];
        } else if (kind.thin) {
          // Thinned against the ground's own lushness field, not against a
          // fresh noise: the pale ground and the bare ground have to be the
          // same ground or the cover argues with what it is standing on.
          const centre = sampleRoad(this.road, clumpS, this.riverScratch);
          const cx = centre.x + Math.cos(centre.heading) * clumpSide * clumpMagnitude;
          const cz = roadZ(centre) - Math.sin(centre.heading) * clumpSide * clumpMagnitude;
          clumpDropped = rand() < meadowDryness(cx, cz) * kind.thin;
        } else {
          clumpDropped = false;
        }
      }
      remaining--;
      if (clumpDropped) continue;

      // The clump radius grows with the plant unless the kind says otherwise:
      // a stand of ferns is two metres across, a patch of grass is not.
      const spreadIn = clump > 0 ? (kind.clumpRadius ?? 0.55 + clump * 0.22) : 0;
      // Sideways, a clump can never be wider than the band it grows in. Let
      // it be, and every member lands on one edge or the other and the band
      // fills with two lines instead of a patch — which is what the crown of
      // the road did on the first attempt, since a metre-wide clump does not
      // fit in a quarter-metre strip. The meadow bands are tens of metres
      // across and never reach this.
      const lateral = Math.min(spreadIn, (clumpZone[1] - clumpZone[0]) * 0.5);
      /*
       * Members fall on a *radius* with density falling off from the middle,
       * not on a square of uniform jitter.
       *
       * This is the second half of "clump, don't scatter", and without it the
       * first half buys almost nothing: a uniform box of jitter is an even
       * scatter over a small area, so a clump of seven reads as seven separate
       * plants that happen to be near each other. `pow(rand, 0.8)` on the
       * radius puts the density highest at the centre and trailing off at the
       * rim, which is a patch with a middle — and a patch with a middle is
       * what the eye reads as one plant colony rather than as debris.
       */
      const spin = rand() * Math.PI * 2;
      const reach = clump > 0 ? Math.pow(rand(), 0.8) : 0;
      const s = clumpS + Math.cos(spin) * reach * spreadIn;
      // Held inside the band it was drawn from, rather than merely pushed
      // off the centreline. That is how a tuft used to end up growing in a
      // wheel rut: the jitter is free to leave the band, so the only
      // correction that works is one the band itself defines.
      const magnitude = clamp(
        clumpMagnitude + Math.sin(spin) * reach * lateral,
        clumpZone[0],
        clumpZone[1],
      );

      const sample = sampleRoad(this.road, s);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      // A riverbank kind measures its offset from the channel's centreline;
      // everything else measures it from the road's.
      const river = clumpRiver ?? this.riverAt(s);
      const u = clumpRiver ? river.u + (clumpSide * magnitude) / river.square : clumpSide * magnitude;
      const x = sample.x + nx * u;
      const z = roadZ(sample) + nz * u;
      // Carriageway kinds stand on the graded surface, rut and all; anything
      // in the channel stands on the carved bank. Off the road `rutDrop` is
      // zero and away from the river `riverShape` is the identity, so for most
      // of the world this is still plainly `terrainHeight`.
      const riverD = riverDistance(river, u);
      const ground = riverShape(river, u, terrainHeight(this.road, x, z));
      const y = ground + rutDrop(u);
      // Nothing that is not a reed grows under water. Tested here rather than
      // by narrowing every kind's band, because the waterline is a property of
      // the ground and not of the scatter: it moves with the terrain, and a
      // band wide enough to be safe everywhere would be a bare margin around
      // the whole river.
      // The bank belongs to the kinds placed for it. A meadow tuft on a silt
      // bank is not merely wrong about the ground it is standing on — it is
      // what closed the one value break the waterline has to hold, because the
      // cover carried its own colour over the top of the mud.
      const drowned =
        (river.lane > 0.5 && Math.abs(u) < BRIDGE_HALF_WIDTH_M + 0.5 && riverD < river.reach) ||
        (!kind.riverBand &&
        river.strength > 0 &&
        riverD < river.reach &&
        (ground < river.surfaceY + 0.12 || riverD < river.half + RIVER_BANK_M * 1.5));

      this.scratchPos.set(x, y, z);
      const turn = rand();
      this.scratchQuat.setFromAxisAngle(this.upAxis, turn * Math.PI * 2);
      const scale = randRange(rand, kind.scale[0], kind.scale[1]) * clumpScale;
      const lies = kind.key !== 'log' || this.lieAlong(this.scratchQuat, this.scratchPos, turn * Math.PI * 2, logLength() * scale);
      if (kind.bedded && kind.key !== 'log') this.bedInGround(this.scratchQuat, x, z);
      // Non-uniform scaling on the vertical axis: a field where every tuft
      // is a scaled copy of one tuft reads as wallpaper. Kept narrow —
      // at 1.3 the tallest grass came out half again as tall as the
      // geometry was drawn to be, which is how the ankle-high tufts ended
      // up at the bard's knee.
      this.scratchScale.set(scale, scale * randRange(rand, 0.85, 1.15), scale);
      const variant = variants === 1 ? 0 : Math.floor(rand() * variants);
      const color = kind.colorOf ? kind.colorOf(palette, rand) : 0xffffff;
      // Tested last, after every draw this instance was going to make, so a
      // clearing removes plants without moving the ones around it. Skipping
      // earlier would leave the random stream short and reshuffle the whole
      // chunk the moment a camp appeared.
      //
      // Only the kinds that cast shadows are cleared. That is not a
      // coincidence dressed up as a rule: a thing big enough to be worth
      // giving a shadow map is a thing big enough to stand in front of a
      // campfire, and grass and flowers growing up to the camp are exactly
      // what a camp in a meadow should look like. Where feet have been, out
      // to the log, nothing grows at all (`isTrodden`).
      if (drowned || !lies) continue;
      if (this.camp !== null && isTrodden(this.camp.layout, x - this.camp.x, z - this.camp.z)) continue;
      if (
        kind.castShadow &&
        (this.inClearing(x, z) || insideLandmark(landmarks, x, z) || this.insideDressing(x, z))
      ) {
        continue;
      }
      const at = kind.patched ? patchAt((s - s0) / CHUNK_LENGTH, u, variant) : { patch: 0, variant };
      buckets[at.patch * variants + at.variant].push({
        matrix: new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale),
        color,
      });
    }

    /*
     * The guaranteed large-form anchor (task 190), on top of the ordinary
     * scatter above rather than counted in it — this chunk's `count` draws
     * come from `scatter:${kind.key}:${index}`'s own stream and are
     * untouched by whether an anchor lands here too. Placement is already
     * resolved and excluded against the static world by
     * `chooseLargeFormAnchor`; the one exclusion left to check here is the
     * dynamic camp clearing, exactly the way the tree sentinel checks it at
     * draw time rather than baking it into the site itself.
     */
    if (isAnchorKind && largeFormAnchor && !this.inClearing(largeFormAnchor.site.x, largeFormAnchor.site.z)) {
      const { site, look } = largeFormAnchor;
      const river = this.riverAt(site.s);
      const ground = riverShape(river, site.u, terrainHeight(this.road, site.x, site.z));
      const y = ground + rutDrop(site.u);
      this.scratchPos.set(site.x, y, site.z);
      const turn = look() * Math.PI * 2;
      this.scratchQuat.setFromAxisAngle(this.upAxis, turn);
      const scale = randRange(look, kind.scale[0], kind.scale[1]);
      const lies = kind.key !== 'log' || this.lieAlong(this.scratchQuat, this.scratchPos, turn, logLength() * scale);
      if (kind.bedded && kind.key !== 'log') this.bedInGround(this.scratchQuat, site.x, site.z);
      this.scratchScale.set(scale, scale * randRange(look, 0.85, 1.15), scale);
      const variant = variants === 1 ? 0 : Math.floor(look() * variants);
      const color = kind.colorOf ? kind.colorOf(palette, look) : 0xffffff;
      if (lies) {
        buckets[variant].push({
          matrix: new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale),
          color,
        });
      }
    }

    const material = { foliage: this.foliageMaterial, bush: this.bushMaterial, solid: this.solidMaterial }[kind.material];
    const meshes: InstancedMesh[] = [];
    for (let b = 0; b < buckets.length; b++) {
      if (buckets[b].length === 0) continue;
      const geometry = kind.geometry(b % variants);
      const list = KEPT_FROM_MET.has(kind.key)
        ? this.clearMeetings(index, geometry, buckets[b], (ahead, aside, _rise, _height, reach) => growsFromMet(ahead, aside, reach))
        : buckets[b];
      if (list.length === 0) continue;
      const mesh = new InstancedMesh(geometry, material, list.length);
      mesh.castShadow = this.castShadows && kind.castShadow;
      mesh.receiveShadow = false;
      mesh.name = `${kind.key}-${index}`;
      for (let i = 0; i < list.length; i++) {
        mesh.setMatrixAt(i, list[i].matrix);
        mesh.setColorAt(i, this.scratchColor.setHex(list[i].color));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      // Room for the wind, which moves a tip after the sphere is measured.
      if (kind.patched && mesh.boundingSphere) mesh.boundingSphere.radius += 0.5;
      meshes.push(mesh);
    }
    return meshes;
  }

  /**
   * Which of rock/shrub/log stands at this chunk's guaranteed large-form
   * anchor (task 190), and where — or null if no legal site was found.
   *
   * Resolved once per chunk build and shared by all three `buildScatter`
   * calls, exactly as `landmarks` already is: the site and which kind ends
   * up drawn there don't depend on which of rock/shrub/log is asking, so
   * computing it three times over would just repeat the same
   * `largeFormAnchorSites` call for no reason.
   *
   * The kind is chosen with the same `weightedPick` the tree canopy uses,
   * weighted by the biome's own `density.rock/shrub/log` — a biome that
   * carries no logs at all (village, density 0) can therefore never draw
   * its anchor as one, matching `buildScatter`'s own zero-density skip for
   * that kind.
   */
  private chooseLargeFormAnchor(index: number, landmarks: Landmark[]): LargeFormAnchor | null {
    const [site] = largeFormAnchorSites(this.road, index, (s, u, x, z) => {
      const river = this.riverAt(s);
      const riverD = riverDistance(river, u);
      const y = riverShape(river, u, terrainHeight(this.road, x, z));
      const drowned = river.strength > 0 && riverD < river.reach && y < river.surfaceY + 0.4;
      return drowned || insideLandmark(landmarks, x, z) || this.insideDressing(x, z);
    });
    if (!site) return null;
    const palette = paletteFor(biomeAt(this.road, site.s));
    const look = mulberry32(site.seed);
    const kind = weightedPick(look, LARGE_FORM_ANCHOR_KINDS, (k) => palette.density[k]);
    return { site, kind, look };
  }

  /**
   * Trees, one instanced mesh per species present in the chunk.
   *
   * Species is chosen per *instance* from the palette's weights rather than
   * per chunk, so a band boundary produces a genuinely mixed wood for a
   * stretch instead of a line where oaks stop and pines start.
   */
  private buildTrees(index: number, landmarks: Landmark[]): InstancedMesh[] {
    const s0 = index * CHUNK_LENGTH;
    const rand = mulberry32(subSeed(this.road.seed, `trees:${index}`));
    const palette = paletteFor(biomeAt(this.road, s0 + CHUNK_LENGTH / 2));

    const area = CHUNK_LENGTH * (TREE_REACH_M - VERGE.tree) * 2;
    const count = Math.max(0, Math.round(area * 0.0042 * palette.density.tree * this.density));
    if (count === 0) return [];

    // Instance colours run from this to white, and the geometry is painted
    // with the *lighter* canopy colour, so the pair still spans the whole
    // canopy..canopyVariant range while leaving the trunk recognisably bark.
    const canopyTint = channelRatio(palette.canopy, palette.canopyVariant);

    // Bucket the placements by (species, variant) first, then build one
    // InstancedMesh per bucket. Building a mesh per tree would be hundreds
    // of draw calls; a single mesh for all species is impossible because
    // they are different geometries.
    const buckets = new Map<string, Array<{ matrix: Matrix4; color: number }>>();

    for (let i = 0; i < count; i++) {
      const s = s0 + rand() * CHUNK_LENGTH;
      const side = rand() < 0.5 ? -1 : 1;
      const u = side * treeOffset(this.road, s, rand());
      const sample = sampleRoad(this.road, s);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      const x = sample.x + nx * u;
      const z = roadZ(sample) + nz * u;
      const river = this.riverAt(s);
      const riverD = riverDistance(river, u);
      const y = riverShape(river, u, terrainHeight(this.road, x, z));
      // Willows lean over water; nothing grows *in* it. A tree standing on the
      // bed with its trunk through the surface is the single most obvious way
      // to make a river read as a texture rather than as a place.
      const drowned = river.strength > 0 && riverD < river.reach && y < river.surfaceY + 0.4;

      const kind = weightedPick(rand, palette.trees, (entry) => entry.weight).kind;
      const variant = Math.floor(rand() * TREE_VARIANTS);
      const key = `${kind}:${variant}`;

      this.scratchPos.set(x, y - 0.15, z);
      this.scratchQuat.setFromAxisAngle(this.upAxis, rand() * Math.PI * 2);
      const scale = randRange(rand, 0.75, 1.35);
      this.scratchScale.set(scale, scale * randRange(rand, 0.85, 1.25), scale);
      const matrix = new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale);

      // Species biases where in the canopy range it draws its colour from,
      // rather than every species drawing from the whole spread. A conifer
      // that can come out the same green as the broadleaf beside it loses
      // half the distinction its silhouette was working for — at eighty
      // metres, "darker and bluer" is as much of a species cue as "pointed".
      const shade =
        kind === 'conifer'
          ? rand() * 0.4
          : kind === 'willow'
            ? 0.35 + rand() * 0.5
            : 0.3 + rand() * 0.7;
      const color = mixColor(canopyTint, 0xffffff, shade);
      // Last, after every draw, for the reason given in `buildScatter`.
      if (
        drowned ||
        inView(this.road, s, u) ||
        this.hidesStop(s, u) ||
        this.inClearing(x, z) ||
        insideLandmark(landmarks, x, z) ||
        this.insideDressing(x, z)
      ) {
        continue;
      }
      const list = buckets.get(key);
      if (list) list.push({ matrix, color });
      else buckets.set(key, [{ matrix, color }]);
    }

    /*
     * The wayside sentinels (task 180, guaranteed by task 167): one large
     * tree per stretch stood INSIDE the ordinary tree verge, close enough to
     * the road that walking past it puts a trunk or a canopy mass across the
     * frame's edge.
     *
     * Every A Short Hike reference frame crops canopy, cliff or rock through
     * its edges; every one of this game's postcards opened on a clean ground
     * plane, and two critique waves running named it — "frame edges left
     * untouched" (wave 8, seven frames), with 04's tent the sole exception
     * and explicitly kept. A composed near mass is the cheapest depth the
     * frame can buy, and it has to be a WORLD object, not a camera-attached
     * wing: the walk is live, and a mass that moves with the camera is a
     * sticker on the lens.
     *
     * Placement lives in `waysideSentinelSites` — pure, exported, and pinned
     * by its own tests, because the wave-9 panel showed this system leaking
     * silently. Scale runs above the ordinary spread's top: a sentinel is
     * composition, and a small one is just a misplaced tree. The static
     * exclusions (river, landmarks, stop dressings) redraw the site rather
     * than deleting it; the camp clearing is the one check that still simply
     * drops the tree.
     */
    const sentinelSites = waysideSentinelSites(this.road, index, (s, u, x, z) => {
      const river = this.riverAt(s);
      const riverD = riverDistance(river, u);
      const y = riverShape(river, u, terrainHeight(this.road, x, z));
      const drowned = river.strength > 0 && riverD < river.reach && y < river.surfaceY + 0.4;
      return drowned || inView(this.road, s, u) || this.hidesStop(s, u) || insideLandmark(landmarks, x, z) || this.insideDressing(x, z);
    });
    for (const site of sentinelSites) {
      if (this.inClearing(site.x, site.z)) continue;
      const look = mulberry32(site.seed);
      const kind = weightedPick(look, palette.trees, (entry) => entry.weight).kind;
      const variant = Math.floor(look() * TREE_VARIANTS);
      const key = `${kind}:${variant}`;

      const river = this.riverAt(site.s);
      const y = riverShape(river, site.u, terrainHeight(this.road, site.x, site.z));
      this.scratchPos.set(site.x, y - 0.15, site.z);
      this.scratchQuat.setFromAxisAngle(this.upAxis, look() * Math.PI * 2);
      const scale = randRange(look, 1.35, 1.7);
      this.scratchScale.set(scale, scale * randRange(look, 1.0, 1.3), scale);
      const matrix = new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale);

      const shade =
        kind === 'conifer'
          ? look() * 0.4
          : kind === 'willow'
            ? 0.35 + look() * 0.5
            : 0.3 + look() * 0.7;
      const color = mixColor(canopyTint, 0xffffff, shade);
      const list = buckets.get(key);
      if (list) list.push({ matrix, color });
      else buckets.set(key, [{ matrix, color }]);
    }

    const meshes: InstancedMesh[] = [];
    for (const [key, placed] of buckets) {
      const [kind, variantText] = key.split(':');
      const variant = Number(variantText);
      // The biome is part of the cache key because the trunk and canopy
      // colours are baked in now. Without it, whichever band happened to
      // build `broadleaf:2` first lent its bark to every other band.
      const geometry = cachedGeometry(`tree:${palette.id}:${key}`, () =>
        treeGeometry(kind, {
          trunkColor: palette.trunk,
          canopyColor: palette.canopyVariant,
          seed: treeSeed(kind, variant),
        }),
      );
      const list = this.clearMeetings(index, geometry, this.fitOpening(index, geometry, placed), hangsOverMeeting);
      if (list.length === 0) continue;
      const mesh = new InstancedMesh(geometry, this.treeMaterial(kind), list.length);
      mesh.castShadow = this.castShadows;
      mesh.receiveShadow = false;
      mesh.name = `tree-${kind}-${index}`;
      for (let i = 0; i < list.length; i++) {
        mesh.setMatrixAt(i, list[i].matrix);
        mesh.setColorAt(i, this.scratchColor.setHex(list[i].color));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      meshes.push(mesh);
    }
    return meshes;
  }

  /** A chunk's trees or bushes without those that `spoils` the settled picture of somebody met. */
  private clearMeetings<T extends { matrix: Matrix4 }>(index: number, geometry: BufferGeometry, placed: T[], spoils: typeof hangsOverMeeting): T[] {
    const middle = (index + 0.5) * CHUNK_LENGTH;
    const halts = this.road.stops
      .filter(({ kind, s }) => (kind === 'encounter' || kind === 'crossroads') && Math.abs(s - middle) < CHUNK_LENGTH / 2 + MET_NEAR_M + STOP_HALT_M)
      .map(({ s }) => sampleRoad(this.road, s - STOP_HALT_M));
    if (halts.length === 0) return placed;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const reach = Math.max(max.x, max.z, -min.x, -min.z);
    return placed.filter(({ matrix: { elements: e } }) =>
      halts.every((halt) => {
        const dx = e[12] - halt.x;
        const dz = e[14] - roadZ(halt);
        const sin = Math.sin(halt.heading);
        const cos = Math.cos(halt.heading);
        const rise = e[13] - terrainHeight(this.road, halt.x, roadZ(halt));
        return !spoils(dx * sin + dz * cos, dx * cos - dz * sin, rise, max.y * e[5], reach * Math.hypot(e[0], e[2]));
      }),
    );
  }

  /** The leg's first two chunks, with every tree shrunk to stand whole in the opening picture. */
  private fitOpening<T extends { matrix: Matrix4 }>(index: number, geometry: BufferGeometry, placed: T[]): T[] {
    if (index > 1) return placed;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const tall = geometry.boundingBox!.max.y;
    const start = sampleRoad(this.road, TRAILHEAD_M);
    const startZ = roadZ(start);
    const ground = terrainHeight(this.road, start.x, startZ);
    const sin = Math.sin(start.heading);
    const cos = Math.cos(start.heading);
    return placed.filter(({ matrix }) => {
      const e = matrix.elements;
      const dx = e[12] - start.x;
      const dz = e[14] - startZ;
      const fit = openingTreeFit(
        dx * sin + dz * cos + OPENING_BACK_M,
        dx * cos - dz * sin,
        e[13] - ground,
        // The tree only turns about its own trunk, so this is its upright scale.
        tall * e[5],
      );
      if (fit === 0) return false;
      if (fit < 1) matrix.scale(this.scratchScale.setScalar(fit));
      return true;
    });
  }

  /**
   * The landmark for one slot, or null if this stretch does not get one.
   *
   * Memoised, and it has to be: three chunks either side of a landmark ask
   * about it while deciding where their trees may stand, and the answer
   * involves a couple of hundred terrain samples. Memoising also makes the
   * null answer cheap, which matters because most slots on a flat road
   * return one.
   */
  private landmarkSlot(slot: number): Landmark | null {
    const cached = this.landmarkSlots.get(slot);
    if (cached !== undefined) return cached;
    const found = this.chooseLandmark(slot);
    this.landmarkSlots.set(slot, found);
    return found;
  }

  private chooseLandmark(slot: number): Landmark | null {
    // Nothing in the first hundred and forty metres — the opening frame of
    // the day is the road and the bard, and it should stay that — and
    // nothing on top of the campfire at the far end.
    const from = Math.max(140, slot * LANDMARK_SPACING_M + 40);
    const to = Math.min(this.road.lengthM - 90, (slot + 1) * LANDMARK_SPACING_M - 40);
    if (to <= from) return null;

    const rand = mulberry32(subSeed(this.road.seed, `landmark:${slot}`));
    const s = this.findCrest(from, to);
    const ridge = this.findRidge(s);
    if (!ridge) return null;

    const palette = paletteFor(biomeAt(this.road, s));
    const kind = weightedPick(rand, palette.landmarks, (entry) => entry.weight).kind;
    // Bigger than the geometry is drawn, in every case. A landmark that
    // measures the same as the trees around it is a tree: the first pass
    // stood a seven-metre chapel among eight-metre broadleaves eighty metres
    // off and it read as a farm building nobody would walk toward. Scale is
    // the cheapest possible fix and the right one — these are single meshes
    // seen at distance, so there is no detail to stretch.
    const scale =
      kind === 'tree'
        ? randRange(rand, 2.1, 2.7)
        : kind === 'chapel'
          ? randRange(rand, 1.25, 1.55)
          : randRange(rand, 1.3, 1.65);

    // How the thing is turned is not decoration. A trilithon whose opening
    // faces along the road is a pair of separate stones; turned across it,
    // the gap of sky between the piers is the whole silhouette. A chapel
    // square-on is a rectangle, so it gets a three-quarter turn that shows
    // the long wall, one gable and the tower breaking the ridge. Only the
    // standing stones are free to face anywhere, because a menhir has no
    // front.
    const heading = sampleRoad(this.road, s).heading;
    const rotation =
      kind === 'trilithon'
        ? heading + randRange(rand, -0.3, 0.3)
        : kind === 'chapel'
          ? heading + (rand() < 0.5 ? Math.PI : 0) + randRange(rand, 0.45, 0.85)
          : rand() * Math.PI * 2;

    return {
      kind,
      s,
      x: ridge.x,
      y: ridge.y,
      z: ridge.z,
      rotation,
      scale,
      variant: Math.floor(rand() * LANDMARK_VARIANTS),
      // Wide enough that nothing stands in front of it. Nine metres was not:
      // the wood keeps its own trees back but says nothing about the ones
      // fifteen metres nearer the camera, and the first chapel raised had a
      // broadleaf planted squarely across it.
      radius: kind === 'tree' ? 16 : 14,
    };
  }

  /**
   * The brow of the road between `from` and `to`, or null if there isn't
   * one worth walking toward.
   *
   * This is the second answer to "where is the high ground". The first — the
   * highest ground in a band either side of the road — measured out to be
   * *below* the lane at every point of every road tried, which sounds like a
   * bug and is in fact geometry. The cross-road relief has a two-hundred
   * metre wavelength and the centreline never leaves ±38 m of the axis, so
   * the road spends the whole day inside a fifth of one wave of it: whether
   * the land beside the road rises or falls is decided once per seed and
   * then holds for twelve hundred metres. On this seed it falls, and it
   * falls on both sides, because x = 0 happens to sit near a crest of that
   * wave.
   *
   * The high ground near a road that follows the landform is therefore the
   * road's own summits, and that is a better place for a landmark anyway:
   * something standing beside the brow you are climbing toward, with the
   * lane running out of sight underneath it, is the composition the whole
   * feature was asked for.
   *
   * There is deliberately no minimum on how much of a brow it has to be.
   * The first version demanded three and a half metres of rise over the
   * approach and got two landmarks on a twelve-hundred-metre road, which is
   * not "one every few hundred metres", it is one twice a day. It was also
   * asking the wrong question: the horizon sits at eye level, so *anything*
   * whose top clears 2.4 m above the ground the player is standing on is
   * already drawn against sky — which is exactly why the ordinary roadside
   * trees in every frame of this game are silhouetted. What the rise buys is
   * not visibility but composition, the lane running out of sight underneath
   * the thing, and taking the highest road in a two-hundred-metre window
   * gets as much of that as the landform has to give.
   */
  private findCrest(from: number, to: number): number {
    let crestS = from;
    let crestY = -Infinity;
    for (let s = from; s <= to; s += 12) {
      const y = sampleRoad(this.road, s).y;
      if (y > crestY) {
        crestY = y;
        crestS = s;
      }
    }
    return crestS;
  }

  /**
   * Where to stand the landmark, given the brow it belongs to.
   *
   * Off to one side, on the highest ground within reach, and on the *near*
   * side of the summit.
   *
   * The first version put it thirty metres past, reasoning that the far
   * slope would put sky behind the base. It does — and it also puts the brow
   * itself between the landmark and everyone approaching, so a five-metre
   * trilithon standing forty metres beyond the crest was invisible from a
   * hundred metres back and then appeared, fully formed, as the bard came
   * over the top. A landmark that cannot be seen from the approach is not a
   * landmark. Sky behind it was never in doubt anyway: the horizon sits at
   * eye level, so anything on the summit clears it by its own height.
   *
   * The distance term in the score has to be *strong*, and that took a
   * measurement to believe. At two centimetres per metre it was worth 1.2 m
   * of height across the whole band, and the landform swings further than
   * that over sixty metres — so the search marched to the far limit almost
   * every time.
   *
   * The sight-line test is the other half of the same lesson, and it is the
   * one that is easy to leave out. A landmark is not placed relative to the
   * road, it is placed relative to *the view down the road*, and those two
   * are not the same thing — see `LANDMARK_VIEW_BIAS`. The first trilithon
   * raised here was a perfectly good arch on a perfectly good ridge that
   * never once appeared in a frame. So every candidate is checked from a
   * point two hundred and twenty metres back, against the camera's axis
   * there rather than the road's, and ground that fails is not a landmark
   * site on this road however high it is.
   */
  private findRidge(s: number): { x: number; y: number; z: number } | null {
    const view = sampleRoad(this.road, s - LANDMARK_APPROACH_M);
    const viewZ = roadZ(view);
    let best: { x: number; y: number; z: number } | null = null;
    let bestScore = -Infinity;

    for (let ds = -30; ds <= 6; ds += 9) {
      const sample = sampleRoad(this.road, s + ds);
      const nx = Math.cos(sample.heading);
      const nz = -Math.sin(sample.heading);
      for (let side = -1; side <= 1; side += 2) {
        for (let d = LANDMARK_NEAR_M; d <= LANDMARK_FAR_M; d += 4) {
          const u = side * d;
          const x = sample.x + nx * u;
          const z = roadZ(sample) + nz * u;
          const offAxis =
            Math.atan2(x - view.x, z - viewZ) - view.heading - LANDMARK_VIEW_BIAS;
          if (Math.abs(offAxis) > LANDMARK_MAX_OFF_AXIS) continue;
          const y = terrainHeight(this.road, x, z);
          const score = y - d * 0.05;
          if (score > bestScore) {
            bestScore = score;
            best = { x, y, z };
          }
        }
      }
    }

    return best;
  }

  /** Landmarks whose nominal `s` falls in this chunk, so it builds them. */
  private landmarksInChunk(index: number): Landmark[] {
    const s0 = index * CHUNK_LENGTH;
    // A slot's brow never leaves the slot's own three hundred metres, so at
    // most two slots can reach into a sixty-metre chunk.
    const first = Math.floor(s0 / LANDMARK_SPACING_M);
    const last = Math.floor((s0 + CHUNK_LENGTH) / LANDMARK_SPACING_M);
    const found: Landmark[] = [];
    for (let slot = first; slot <= last; slot++) {
      const landmark = this.landmarkSlot(slot);
      // Hosting is decided by the brow's own `s`, before the lateral search
      // moves the thing sideways and up to thirty metres along. That is what
      // makes "exactly one chunk builds this" true wherever it ends up.
      if (landmark && Math.floor(landmark.s / CHUNK_LENGTH) === index) found.push(landmark);
    }
    return found;
  }

  /** Landmarks close enough to this chunk to be claiming ground in it. */
  private landmarksNear(index: number): Landmark[] {
    const found: Landmark[] = [];
    for (let i = index - 2; i <= index + 2; i++) {
      if (i < 0) continue;
      for (const landmark of this.landmarksInChunk(i)) found.push(landmark);
    }
    return found;
  }

  private raiseLandmark(landmark: Landmark): Mesh {
    const palette = paletteFor(biomeAt(this.road, landmark.s));
    const seed = landmarkSeed(landmark.variant);
    let geometry: BufferGeometry;
    let material: ShaderMaterial;

    if (landmark.kind === 'tree') {
      // The band's own dominant species, so the lone tree on the ridge is
      // recognisably the same tree as the wood it stands apart from.
      const species = palette.trees[0].kind;
      geometry = cachedGeometry(`landmark:tree:${palette.id}:${species}:${landmark.variant}`, () =>
        treeGeometry(species, {
          trunkColor: palette.trunk,
          // Baked at the darker end of the canopy range rather than the
          // lighter one the instanced woods use. Those get their spread from
          // a per-instance tint; a single mesh has no instance colour, so
          // baking the light end would put the palest foliage in the frame on
          // the horizon — the exact mistake the riverside willows made.
          canopyColor: mixColor(palette.canopy, palette.canopyVariant, 0.4),
          // One of the wood's own shapes, so its shading is already stored (run 565).
          seed: treeSeed(species, landmark.variant),
        }),
      );
      material = this.treeMaterial(species);
    } else {
      const options: LandmarkOptions = {
        stone: mixColor(palette.rock, palette.grassDry, 0.18),
        // The chapel roof takes the biome's accent undiluted. Mixed a third
        // of the way toward stone it was the right colour in the material
        // and the wrong one in the frame: a landmark is seen through eighty
        // metres of fog, and fog is already a mix toward grey, so anything
        // pre-greyed arrives at the eye as slate.
        roof:
          landmark.kind === 'chapel'
            ? palette.accent
            : mixColor(palette.rock, palette.trunk, 0.4),
        seed,
      };
      const build =
        landmark.kind === 'chapel'
          ? chapelGeometry
          : landmark.kind === 'trilithon'
            ? trilithonGeometry
            : standingStoneGeometry;
      // The palette is in the key because the colours are baked in, exactly
      // as they are for trees.
      geometry = cachedGeometry(
        `landmark:${landmark.kind}:${palette.id}:${landmark.variant}`,
        () => build(options),
      );
      material = this.landmarkMaterial;
    }

    const mesh = landmark.kind === 'tree' ? asWoodOfOne(geometry, material) : new Mesh(geometry, material);
    // Sunk a little, so a base cut square across a sloping ridge does not
    // show daylight under one corner.
    mesh.position.set(landmark.x, landmark.y - 0.25 * landmark.scale, landmark.z);
    mesh.rotation.y = landmark.rotation;
    mesh.scale.setScalar(landmark.scale);
    mesh.castShadow = this.castShadows;
    mesh.receiveShadow = this.castShadows;
    mesh.name = `landmark-${landmark.kind}`;
    return mesh;
  }

  /**
   * Build one stop's dressing. One mesh, except the busk pitch, which is two:
   * the pole and everything on it, plus the lantern's lit glass on its own
   * emissive material.
   *
   * The two share a transform rather than a group, because the glass's
   * geometry is already built at its anchor in the pole's frame — so the
   * lantern cannot come adrift from the crossbar it hangs on, however either
   * shape is retuned.
   */
  private dressStop(site: StopDressingSite): Mesh[] {
    const palette = paletteFor(biomeAt(this.road, site.s));
    const seed = dressingSeed(site.variant);
    const meshes: Mesh[] = [];

    if (site.shape === 'smoke') {
      const mesh = new Mesh(
        cachedGeometry(`smoke:${palette.id}:${site.variant}`, () =>
          smokeColumnGeometry({
            // Near-white, warmed at the mouth and cooled as it goes: smoke is
            // the one surface in the world whose albedo is genuinely neutral,
            // and the band's own tones are borrowed only far enough that a
            // forest plume and a riverside plume are not the same grey.
            base: mixColor(0xf4ece0, palette.grassDry, 0.3),
            tip: mixColor(0xeceef0, palette.rock, 0.2),
            lean: site.rotation,
            seed,
          }),
        ),
        this.smokeMaterial,
      );
      mesh.position.set(site.x, site.y, site.z);
      // No shadow, either way. A translucent plume has no business stamping
      // one on the camp it is rising out of.
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.name = 'stop-smoke';
      meshes.push(mesh);
      return meshes;
    }

    if (site.shape === 'pitch') {
      const pitch = new Mesh(
        cachedGeometry(`buskpitch:${palette.id}:${site.variant}`, () =>
          buskPitchGeometry({
            timber: mixColor(palette.trunk, palette.rock, 0.22),
            // Undiluted accent, for the reason the chapel roof records: a
            // marker is seen through eighty metres of haze, haze is already a
            // mix toward grey, and anything pre-greyed arrives as slate.
            cloth: palette.accent,
            iron: mixColor(palette.rock, palette.trunk, 0.55),
            seed,
          }),
        ),
        this.dressingMaterial,
      );
      pitch.position.set(site.x, site.y, site.z);
      pitch.rotation.y = site.rotation;
      pitch.castShadow = this.castShadows;
      pitch.receiveShadow = this.castShadows;
      pitch.name = 'stop-busk';
      meshes.push(pitch);

      const glass = new Mesh(
        cachedGeometry('busklantern', () => lanternGlowGeometry()),
        this.lanternMaterial,
      );
      glass.position.copy(pitch.position);
      glass.rotation.y = site.rotation;
      glass.name = 'stop-busk-lantern';
      meshes.push(glass);
      return meshes;
    }

    const cairn = new Mesh(
      cachedGeometry(`wayside:${palette.id}:${site.variant}`, () =>
        waysideCairnGeometry({
          // The cool counterpart to the ridge landmarks' stone, which is
          // pulled toward the dry grass. Same rock, opposite direction, and
          // the difference is the whole of what says "meeting" rather than
          // "monument".
          stone: mixColor(palette.rock, palette.grassShade, 0.28),
          roof: mixColor(palette.canopy, palette.rock, 0.45),
          seed,
        }),
      ),
      this.dressingMaterial,
    );
    cairn.position.set(site.x, site.y - 0.12, site.z);
    cairn.rotation.y = site.rotation;
    cairn.castShadow = this.castShadows;
    cairn.receiveShadow = this.castShadows;
    cairn.name = 'stop-wayside';
    meshes.push(cairn);
    return meshes;
  }

  /**
   * A whole village in one draw, and its lit windows in another once it is
   * evening. The chunk of its last house holds it: the first is at most
   * `COTTAGE_MAX` doors nearer, and that chunk is still there when they are passed.
   */
  private buildCottages(index: number): InstancedMesh[] {
    const last = this.cottages.find(
      (site, i) => this.cottages[i + 1]?.village !== site.village && Math.floor(site.s / CHUNK_LENGTH) === index,
    );
    if (!last) return [];
    let shapes = this.villages.get(last.village);
    if (!shapes) {
      shapes = this.shapeVillage(last);
      this.villages.set(last.village, shapes);
    }
    const walls = this.standOne(shapes.walls, this.houseMaterial, `cottage-${index}`, last);
    walls.castShadow = this.castShadows;
    walls.receiveShadow = this.castShadows;
    const lamps = this.standOne(shapes.lamps, this.windowMaterial, `cottagelamp-${index}`, last);
    lamps.visible = this.lampsLit > 0;
    return [walls, lamps];
  }

  /** One of a shape. Instanced, because that is the program the stones already use. */
  private standOne(
    geometry: BufferGeometry,
    material: ShaderMaterial,
    name: string,
    at: { x: number; y: number; z: number },
  ): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, 1);
    mesh.setMatrixAt(0, new Matrix4());
    mesh.setColorAt(0, this.scratchColor.setHex(0xffffff));
    mesh.position.set(at.x, at.y, at.z);
    mesh.name = name;
    mesh.computeBoundingSphere();
    return mesh;
  }

  /** What the day's view looks at (`viewPlace.ts`): one draw, its lit windows, and what moves on it. */
  private buildViewPlace(index: number): InstancedMesh[] {
    const place = this.viewPlaces.find((each) => Math.floor(each.s / CHUNK_LENGTH) === index);
    if (!place) return [];
    const { kind } = place;
    const walls = this.standOne(
      cachedGeometry(`viewplace:${kind}`, () => viewPlaceGeometry(kind)), this.houseMaterial, `viewplace-${index}`, place,
    );
    walls.castShadow = this.castShadows;
    walls.receiveShadow = this.castShadows;
    // `cottagelamp` is the name `lightWindows` looks for.
    const lamps = this.standOne(
      cachedGeometry(`viewplacelamps:${kind}`, () => viewPlaceLampGeometry(kind)), this.windowMaterial, `cottagelamp-${index}`, place,
    );
    lamps.visible = this.lampsLit > 0;
    const meshes = [walls, lamps];
    if (kind === 'windmill' || kind === 'belfry') {
      const swings = kind === 'belfry';
      const { x, y, z } = swings ? BELL_PIVOT : MILL_HUB;
      const hub = new Vector3(x, y, z)
        .multiplyScalar(place.scale)
        .applyAxisAngle(this.upAxis, place.rotation)
        .add(this.scratchPos.set(place.x, place.y, place.z));
      const mover = this.standOne(
        swings ? cachedGeometry('greatbell', bellGeometry) : cachedGeometry('millsails', millSailsGeometry),
        this.houseMaterial, `${swings ? 'bell' : 'sails'}-${index}`, hub,
      );
      mover.rotation.order = 'YXZ';
      this.mover = mover;
      this.moverSwings = swings;
      this.moveView(0);
      meshes.push(mover);
    }
    for (const mesh of meshes) {
      mesh.rotation.y = place.rotation;
      mesh.scale.setScalar(place.scale);
    }
    return [...meshes, this.buildFootGrass(index, place)];
  }

  /** The meadow's grass, up against the walls of what a view looks at (M235): without it they end on the field in a ruled line. */
  private buildFootGrass(index: number, place: ViewPlace): InstancedMesh {
    const rand = mulberry32(subSeed(this.road.seed, 'view-place/grass'));
    const palette = paletteFor(biomeAt(this.road, place.s));
    const spots = footGrass(place.kind, FOOT_GRASS_EVERY_M, rand);
    const mesh = new InstancedMesh(
      cachedGeometry('grass:0', () => grassTuftGeometry(GRASS_SEEDS[0])), this.foliageMaterial, spots.length,
    );
    const [sin, cos] = [Math.sin(place.rotation) * place.scale, Math.cos(place.rotation) * place.scale];
    spots.forEach((spot, i) => {
      const x = place.x + cos * spot.x + sin * spot.z;
      const z = place.z - sin * spot.x + cos * spot.z;
      const size = randRange(rand, 1.1, 1.9);
      this.scratchQuat.setFromAxisAngle(this.upAxis, rand() * Math.PI * 2);
      this.scratchPos.set(x, terrainHeight(this.road, x, z), z);
      mesh.setMatrixAt(i, new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale.set(size, size * randRange(rand, 0.85, 1.3), size)));
      mesh.setColorAt(i, this.scratchColor.setHex(mixColor(mixColor(palette.grass, palette.grassVariant, rand() * 0.45), palette.grassShade, rand() * 0.25)));
    });
    mesh.name = `viewgrass-${index}`;
    mesh.computeBoundingSphere();
    return mesh;
  }

  /** A note played at the view: the mill, or the bell, feels it. */
  pushView(): void {
    this.moverPush = Math.min(2.2, this.moverPush + 0.55);
  }

  /** The camp's smoke is drawn to be seen from far down the road. Close by it is blots on the sky, so the fire takes over. */
  showSmoke(metres: number): void {
    const far = Math.min(1, Math.max(0, (metres - SMOKE_GONE_M) / (SMOKE_FULL_M - SMOKE_GONE_M)));
    this.smokeMaterial.uniforms.uOpacity.value = SMOKE_OPACITY * far;
  }

  /** The sails always turn a little, and the bell always sways; both fall back to that after a push. */
  moveView(dt: number): void {
    if (!this.mover) return;
    this.moverPush *= Math.exp(-dt / 1.6);
    if (this.moverSwings) {
      this.swingSec = (this.swingSec + dt) % BELL_SWING_SEC;
      this.moverAngle = Math.sin((this.swingSec / BELL_SWING_SEC) * Math.PI * 2) * (0.04 + this.moverPush * 0.2);
    } else {
      this.moverAngle = (this.moverAngle - dt * (0.35 + this.moverPush)) % (Math.PI * 2);
    }
    this.mover.rotation.z = this.moverAngle;
  }

  /** One village's houses about its last one. */
  private shapeVillage(last: CottageSite): { walls: BufferGeometry; lamps: BufferGeometry } {
    const palette = paletteFor('village');
    const placed = this.cottages
      .filter((site) => site.village === last.village)
      .map((site) => {
        this.scratchPos.set(site.x - last.x, site.y - last.y, site.z - last.z);
        this.scratchQuat.setFromAxisAngle(this.upAxis, site.rotation);
        this.scratchScale.setScalar(site.scale);
        return { site, matrix: new Matrix4().compose(this.scratchPos, this.scratchQuat, this.scratchScale) };
      });
    // Tiles and thatch by turns.
    const cottage = (variant: number): BufferGeometry =>
      cachedGeometry(`cottage:${variant}`, () =>
        cottageGeometry({
          wall: 0xf1dfba,
          // Deeper than they look: noon sun lifts a roof a long way.
          roof: variant === 0 ? 0x9e3524 : 0x9c6a30,
          timber: mixColor(palette.trunk, 0x3a2a20, 0.25),
          stone: palette.rock,
          glass: 0x4d5f74,
          cover: variant === 0 ? 'tile' : 'thatch',
          seed: COTTAGE_SEEDS[variant],
        }),
      );
    const lamp = cachedGeometry('cottagelamps', cottageLampGeometry);
    return {
      walls: placedTogether(
        placed.map(({ site, matrix }, i) => ({
          geometry: cottage(i % COTTAGE_SEEDS.length),
          matrix,
          tint: mixColor(0xe9dcd2, 0xffffff, site.wash),
        })),
      ),
      lamps: placedTogether(placed.map(({ matrix }) => ({ geometry: lamp, matrix, tint: 0xffffff }))),
    };
  }

  /** The hour's lamps, 0 to 1. At 0 the lit windows are not drawn at all. */
  lightWindows(amount: number): void {
    if (amount === this.lampsLit) return;
    const was = this.lampsLit > 0;
    this.lampsLit = amount;
    this.windowMaterial.uniforms.uEmissiveStrength.value = amount * 1.3;
    if (was === amount > 0) return;
    for (const chunk of this.chunks.values()) {
      for (const mesh of chunk.meshes) if (mesh.name.startsWith('cottagelamp-')) mesh.visible = amount > 0;
    }
  }

  /**
   * Ground a stop's dressing or a cottage has claimed.
   *
   * This ground is a property of the seed and is claimed for the whole day,
   * exactly as a landmark's is.
   *
   * Scanned in full rather than indexed by chunk, because it is only ever
   * asked about the few kinds big enough to hide something — shrubs, logs,
   * boulders and trees — and a day has fifteen stops.
   */
  private insideDressing(x: number, z: number): boolean {
    const within = (at: { x: number; z: number }, radius: number): boolean =>
      Math.abs(z - at.z) <= radius && (x - at.x) ** 2 + (z - at.z) ** 2 < radius * radius;
    return (
      this.dressings.some(
        (site) =>
          within(site, site.radius) || (site.meeting && within(site.meeting, MEETING_GROUND_M.radius)),
      ) ||
      this.cottages.some((site) => within(site, site.radius) || within(site.garden, site.radius)) ||
      this.viewPlaces.some((place) => within(place, place.radius))
    );
  }

  private disposeChunk(chunk: Chunk): void {
    this.group.remove(chunk.group);
    for (const mesh of chunk.meshes) {
      // Terrain geometry is unique per chunk and must go. Scatter geometry
      // is shared out of the cache and must NOT — disposing it would blank
      // every other chunk using the same grass tuft.
      if (mesh.name.startsWith('terrain-') || mesh.name.startsWith('river-')) {
        mesh.geometry.dispose();
      }
      if (mesh === this.mover) this.mover = null;
      if (mesh instanceof InstancedMesh) mesh.dispose();
    }
    chunk.meshes.length = 0;
  }

  dispose(): void {
    for (const chunk of this.chunks.values()) this.disposeChunk(chunk);
    this.chunks.clear();
    this.terrainMaterial.dispose();
    this.foliageMaterial.dispose();
    this.bushMaterial.dispose();
    this.solidMaterial.dispose();
    for (const { walls, lamps } of this.villages.values()) {
      walls.dispose();
      lamps.dispose();
    }
    this.villages.clear();
    this.bridgeShape?.dispose();
    this.houseMaterial.dispose();
    this.windowMaterial.dispose();
    this.waterMaterial.dispose();
    this.waterSample.geometry.dispose();
    this.landmarkMaterial.dispose();
    this.dressingMaterial.dispose();
    this.lanternMaterial.dispose();
    this.smokeMaterial.dispose();
    for (const material of this.trunkMaterials.values()) material.dispose();
    this.trunkMaterials.clear();
  }
}
