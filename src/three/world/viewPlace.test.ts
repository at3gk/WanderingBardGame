/** What a view looks at (M73, run 500): one for nearly every view, in the picture, and in nobody's way. */
import { describe, expect, it } from 'vitest';
import { generateRoad, sampleRoad } from '../../core/road';
import { createPainterlyGlobals } from '../painterly';
import { cottageSites, ROAD_HALF_WIDTH, WorldStreamer } from './WorldStreamer';
import { outwardFraction } from './geometry';
import { isSeenThrough, VIEW_PLACE_HALF_M, VIEW_PLACE_ORDER, viewPlaceOfLeg, type ViewPlace } from './viewPlace';
import { bellGeometry, millSailsGeometry, viewPlaceGeometry, viewPlaceLampGeometry } from './viewPlaceGeometry';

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
      expect(walls.attributes.position.count).toBeLessThan(2500);
      expect(outwardFraction(walls), kind).toBeGreaterThan(0.55);
      expect(viewPlaceLampGeometry(kind).attributes.aMatter).toBeDefined();
    }
    expect(bellGeometry().attributes.position.count).toBeLessThan(600);
    expect(millSailsGeometry().attributes.position.count).toBeLessThan(600);
  });
});
