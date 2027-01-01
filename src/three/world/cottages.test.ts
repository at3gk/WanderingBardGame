/** Where a village's houses stand (M55, run 485): off the lane, out of the way of people and views, and there. */
import { describe, expect, it } from 'vitest';
import { generateRoad, sampleRoad } from '../../core/road';
import { CHUNK_LENGTH, COTTAGE_BUSK_AHEAD_M, COTTAGE_SEEDS, cottageSites, ROAD_HALF_WIDTH, stopDressingSites } from './WorldStreamer';
import {
  AO_VERTEX_BUDGET,
  COTTAGE_HALF_DEPTH_M,
  COTTAGE_HALF_LENGTH_M,
  cottageGeometry,
  cottageLampGeometry,
} from './geometry';

const ROADS = Array.from({ length: 60 }, (_, i) => generateRoad(9000 + i * 7919, `2026-07-${(i % 28) + 1}`));

describe('cottageSites', () => {
  it('stands two houses or more in every village, and none anywhere else', () => {
    for (const road of ROADS) {
      const sites = cottageSites(road);
      road.bands.forEach((band, b) => {
        const here = sites.filter((site) => site.village === b);
        if (band.biomeId !== 'village') expect(here).toEqual([]);
        else expect(here.length, `${road.dayKey} ${band.startS}-${band.endS}`).toBeGreaterThanOrEqual(2);
        for (const site of here) {
          expect(site.s).toBeGreaterThan(band.startS);
          expect(site.s).toBeLessThan(band.endS);
        }
      });
    }
  });

  it('keeps every corner off the road', () => {
    const corner = Math.hypot(COTTAGE_HALF_LENGTH_M, COTTAGE_HALF_DEPTH_M);
    for (const site of ROADS.flatMap((road) => cottageSites(road))) {
      expect(Math.abs(site.u) - corner * site.scale).toBeGreaterThan(ROAD_HALF_WIDTH + 1);
    }
  });

  it('leaves room where people are met, and nothing in a view', () => {
    for (const road of ROADS) {
      for (const site of cottageSites(road)) {
        for (const stop of road.stops) {
          expect(Math.abs(site.s - stop.s)).toBeGreaterThanOrEqual(13);
          if (stop.kind === 'vista' && site.s > stop.s) expect(site.s - stop.s).toBeGreaterThanOrEqual(60);
        }
      }
    }
  });

  it('puts no house behind a busk\'s banner, from the road up to it (M190)', () => {
    let near = 0;
    for (const road of ROADS) {
      const houses = cottageSites(road);
      for (const stop of road.stops.filter(({ kind }) => kind === 'busk')) {
        const pitch = stopDressingSites(road).find((site) => site.seed === stop.seed)!;
        for (const house of houses.filter(({ s }) => s > stop.s && s - stop.s < COTTAGE_BUSK_AHEAD_M)) {
          near += 1;
          for (const back of [55, 40, 25, 12, 4]) {
            const eye = sampleRoad(road, stop.s - back);
            const bearing = (at: { x: number; z: number }) => Math.atan2(at.x - eye.x, at.z - eye.s);
            const half = (COTTAGE_HALF_LENGTH_M * house.scale) / Math.hypot(house.x - eye.x, house.z - eye.s);
            const where = `${road.dayKey}, house ${(house.s - stop.s).toFixed(0)} m on, from ${back} m`;
            expect(Math.abs(bearing(house) - bearing(pitch)), where).toBeGreaterThan(half);
          }
        }
      }
    }
    expect(near).toBeGreaterThan(5);
  });

  it('is short enough for the chunk of its last house to outlast its first on the shortest window', () => {
    for (const road of ROADS) {
      const sites = cottageSites(road);
      for (const last of sites.filter((site, i) => sites[i + 1]?.village !== site.village)) {
        const first = sites.find((site) => site.village === last.village)!;
        // Five chunks ahead on Low: the first house is there from 120 m off.
        expect(5 * CHUNK_LENGTH - (last.s - first.s)).toBeGreaterThan(120);
      }
    }
  });

  it('is the same village for everybody', () => {
    expect(cottageSites(ROADS[3])).toEqual(cottageSites(ROADS[3]));
  });
});

describe('cottageGeometry', () => {
  const paint = { wall: 0xffffff, roof: 0xffffff, timber: 0xffffff, stone: 0xffffff, glass: 0xffffff };

  it('is cheap, and its lit panes stand just proud of the dark ones', () => {
    for (const seed of COTTAGE_SEEDS) {
      const walls = cottageGeometry({ ...paint, seed });
      // The roof's rows are 2000 of these, and are never baked.
      expect(walls.attributes.position.count).toBeLessThan(AO_VERTEX_BUDGET / 2);
      expect(walls.attributes.aMatter).toBeDefined();
    }
    const lamps = cottageLampGeometry();
    lamps.computeBoundingBox();
    expect(lamps.boundingBox!.max.z).toBeCloseTo(COTTAGE_HALF_DEPTH_M + 0.11);
  });

  it('turns its walls and roof outward', () => {
    const { position, normal } = cottageGeometry(paint).attributes;
    let roofUp = 0;
    let front = 0;
    for (let i = 0; i < position.count; i++) {
      if (normal.getY(i) > 0.5 && normal.getY(i) < 0.9 && position.getY(i) > 2) roofUp += 1;
      if (normal.getZ(i) > 0.99 && Math.abs(position.getZ(i) - COTTAGE_HALF_DEPTH_M) < 1e-6 && position.getY(i) < 0) front += 1;
    }
    expect(roofUp).toBeGreaterThanOrEqual(12);
    expect(front).toBeGreaterThan(0);
  });

  it('lays the roof in rows, face up, each piece its own shade', () => {
    for (const cover of ['tile', 'thatch'] as const) {
      const { position, normal, color } = cottageGeometry({ ...paint, roof: 0x808080, cover }).attributes;
      const shades = new Set<string>();
      for (let i = 0; i < position.count; i++) {
        // On either slope, off the gable ends: whatever is there looks up, or out over the eaves.
        if (color.getX(i) > 0.75 || position.getY(i) < 2.2 || Math.abs(normal.getX(i)) > 0.5) continue;
        if (normal.getY(i) < 0.5) continue;
        expect(normal.getZ(i) * position.getZ(i)).toBeGreaterThanOrEqual(-1e-6);
        shades.add(color.getX(i).toFixed(3));
      }
      expect(shades.size, cover).toBeGreaterThan(40);
    }
  });
});
