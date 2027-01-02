/** What a view looks at (M73, run 500): one for nearly every view, in the picture, and in nobody's way. */
import { describe, expect, it } from 'vitest';
import { generateRoad, sampleRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { cottageSites, ROAD_HALF_WIDTH, WorldStreamer } from './WorldStreamer';
import { mulberry32 } from '../../core/rng';
import { matterId } from '../render/surfaces';
import { outwardFraction } from './geometry';
import { isSeenThrough, VIEW_PLACE_HALF_M, VIEW_PLACE_ORDER, viewPlaceOfLeg, viewSide, type ViewPlace } from './viewPlace';
import { bellGeometry, FEET, footGrass, millSailsGeometry, MORTAR, viewPlaceGeometry, viewPlaceLampGeometry } from './viewPlaceGeometry';

const ROADS = Array.from({ length: 60 }, (_, i) => generateRoad(9000 + i * 7919, `2026-07-${(i % 28) + 1}`));
const KINDS = VIEW_PLACE_ORDER;

/** As the world makes them: with its river, and its houses. */
const placed = ROADS.map((road, campfires) => {
  const world = new WorldStreamer(road, createPainterlyGlobals(), { campfires });
  const places = (world as unknown as { viewPlaces: ViewPlace[] }).viewPlaces;
  world.dispose();
  return { road, places };
});

describe('viewPlaces', () => {
  it('gives nineteen views in twenty something to look at, and every kind its turn', () => {
    const views = ROADS.flatMap((road) => road.stops.filter((stop) => stop.kind === 'vista')).length;
    const all = placed.flatMap(({ places }) => places);
    expect(all.length / views).toBeGreaterThan(0.95);
    for (const kind of KINDS) expect(all.filter((p) => p.kind === kind).length).toBeGreaterThan(all.length / 7);
  });

  it('stands off the lane, off the houses and away from every stop', () => {
    for (const { road, places } of placed) {
      for (const place of places) {
        const lane = sampleRoad(road, place.z);
        expect(Math.abs(place.x - lane.x) * Math.cos(lane.heading)).toBeGreaterThan(VIEW_PLACE_HALF_M + ROAD_HALF_WIDTH - 1);
        for (const house of cottageSites(road, place.kind)) expect(Math.hypot(place.x - house.x, place.z - house.z)).toBeGreaterThan(8);
        for (const stop of road.stops) {
          expect(Math.hypot(place.x - sampleRoad(road, stop.s).x, place.z - stop.s)).toBeGreaterThanOrEqual(15);
        }
      }
    }
  });

  it('is inside what an upright phone sees from the view', () => {
    for (const { road, places } of placed) {
      for (const place of places) {
        const seen = road.stops.some((stop) => {
          if (stop.kind !== 'vista') return false;
          const { x, heading } = sampleRoad(road, stop.s);
          const ahead = (place.x - x) * Math.sin(heading) + (place.z - stop.s) * Math.cos(heading);
          const right = (place.z - stop.s) * Math.sin(heading) - (place.x - x) * Math.cos(heading);
          return ahead > 39 && ahead < 77 && right >= ahead * -0.071 && right <= ahead * 0.211;
        });
        expect(seen).toBe(true);
      }
    }
  });
});

describe('what is behind it (M203)', () => {
  it('is never a house, where it has an opening that one would fill', () => {
    let behind = 0;
    let all = 0;
    for (const { road, places } of placed) {
      for (const place of places.filter(({ kind }) => isSeenThrough(kind))) {
        const houses = cottageSites(road, place.kind);
        const stop = road.stops.filter(({ kind, s }) => kind === 'vista' && s < place.z).at(-1)!;
        const eye = sampleRoad(road, stop.s);
        const bearing = (at: { x: number; z: number }) => Math.atan2(at.x - eye.x, at.z - eye.s);
        const away = (at: { x: number; z: number }) => Math.hypot(at.x - eye.x, at.z - eye.s);
        all += 1;
        const hides = houses.some((house) => away(house) > away(place) && away(house) < 140
          && Math.abs(bearing(house) - bearing(place)) < 3.5 / away(place) + 3 / away(house));
        if (hides) behind += 1;
      }
    }
    expect(all).toBeGreaterThan(15);
    expect(behind).toBe(0);
  });
});

describe('whose turn it is (M173)', () => {
  it('is another each walk, and none comes back within five', () => {
    for (let fires = 0; fires < 40; fires++) {
      expect(new Set([0, 1, 2, 3, 4].map((n) => viewPlaceOfLeg(fires + n))).size).toBe(5);
    }
  });
});

describe('the shapes', () => {
  it('are cheap and face outward', () => {
    for (const kind of KINDS) {
      const walls = viewPlaceGeometry(kind);
      expect(walls.attributes.position.count).toBeLessThan(3600);
      expect(outwardFraction(walls), kind).toBeGreaterThan(0.55);
      expect(viewPlaceLampGeometry(kind).attributes.aMatter).toBeDefined();
    }
    expect(bellGeometry().attributes.position.count).toBeLessThan(600);
    expect(millSailsGeometry().attributes.position.count).toBeLessThan(600);
  });

  it('have stones in their walls, and none over a window or a door (M235)', () => {
    for (const kind of KINDS) {
      const walls = viewPlaceGeometry(kind);
      const lamps = viewPlaceLampGeometry(kind).attributes.position;
      const { position, aMatter } = walls.attributes;
      let inWindow = 0;
      for (let pane = 0; pane < lamps.count; pane += 36) {
        const at = Array.from({ length: 36 }, (_, i) => [lamps.getX(pane + i), lamps.getY(pane + i), lamps.getZ(pane + i)]);
        const [l, r] = [Math.min(...at.map(([x]) => x)), Math.max(...at.map(([x]) => x))];
        const [low, high] = [Math.min(...at.map(([, y]) => y)), Math.max(...at.map(([, y]) => y))];
        const front = Math.max(...at.map(([, , z]) => z));
        for (let i = 0; i < position.count; i++) {
          if (aMatter.getX(i) !== matterId('stone')) continue;
          const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
          if (x > l && x < r && y > low && y < high && z > front - 0.4) inWindow += 1;
        }
      }
      expect(inWindow, kind).toBe(0);
      // Two triangles of mortar are behind each.
      const color = walls.attributes.color;
      const mortar = Object.values(MORTAR).map((hex) => Math.fround((hex >> 16) / 255));
      const behind = Array.from({ length: color.count }, (_, i) => color.getX(i)).filter((red) => mortar.includes(red)).length;
      expect(behind / 6, kind).toBeGreaterThan(12);
    }
  });

  it('have grass at the foot of every wall, never in a wall or on a doorstep', () => {
    for (const kind of KINDS) {
      const spots = footGrass(kind, 0.2, mulberry32(5));
      for (const { x, z, w, d, round } of FEET[kind]) {
        const inside = spots.filter((p) => (round ? Math.hypot(p.x - x, p.z - z) < w : Math.abs(p.x - x) < w && Math.abs(p.z - z) < d));
        // The castle's wall runs into its towers, and so may the grass along it.
        if (kind !== 'castle') expect(inside.length, kind).toBe(0);
        expect(spots.filter((p) => Math.hypot(p.x - x, p.z - z) < w + d + 1).length, kind).toBeGreaterThan(15);
      }
      expect(spots.length).toBeLessThan(260);
    }
    expect(footGrass('castle', 0.1, mulberry32(5)).filter((p) => p.z > 0 && Math.abs(p.x) < 1)).toEqual([]);
  });
});

describe('viewSide (M236)', () => {
  it('says where the building stands until he is past it, and nothing elsewhere', () => {
    const sides = { left: 0, right: 0 };
    for (const { road, places } of placed) {
      for (const place of places) {
        const view = road.stops.find((stop) => stop.kind === 'vista' && stop.s < place.s && place.s - stop.s < 80);
        expect(view).toBeDefined();
        const side = viewSide(road, places, view!.s + 4);
        expect(side).not.toBeNull();
        sides[side!]++;
        expect(viewSide(road, [place], place.s + 1)).toBeNull();
        expect(viewSide(road, [place], place.s - 200)).toBeNull();
      }
    }
    expect(sides.right).toBeGreaterThan(sides.left);
  });

  it('tells left from right', () => {
    const { road, places } = placed.find((each) => each.places.length > 0)!;
    const eye = sampleRoad(road, 200);
    const at = (right: number): ViewPlace => ({
      ...places[0],
      s: 240,
      x: eye.x + Math.sin(eye.heading) * 40 - Math.cos(eye.heading) * right,
      z: eye.s + Math.cos(eye.heading) * 40 + Math.sin(eye.heading) * right,
    });
    expect(viewSide(road, [at(9)], 200)).toBe('right');
    expect(viewSide(road, [at(-4)], 200)).toBe('left');
  });
});
