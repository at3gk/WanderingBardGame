/** The last steps of the day (M217): round the log's end, over nothing, and down onto it from in front. */
import { describe, expect, it } from 'vitest';
import { WALK_SPEED } from '../../core/walk';
import { campfireLayout, festivalCentre, roadOffset, SEAT_LOG_LENGTH_M } from './campfireLayout';
import { STAND_AHEAD_M, ToTheSeat, festivalEdge, onTheSeat, type Place } from './toTheSeat';

const DT = 1 / 60;
const camps = Array.from({ length: 200 }, (_, i) => campfireLayout(1000 + i * 7919, 0.4));
/** He leaves the lane this far short of the camp. */
const lane = (short: number): Place => ({ x: -Math.sin(0.4) * short, z: -Math.cos(0.4) * short, heading: 0.4 });

function walk(from: Place, seat: Place, standing = false): { way: ToTheSeat; places: Place[] } {
  const way = new ToTheSeat(from, seat, standing);
  const places = [way.place()];
  for (let i = 0; i < 1200 && !way.there; i++) {
    way.walk(DT);
    places.push(way.place());
  }
  return { way, places };
}

describe('the way to the seat', () => {
  it('starts where he was, the way he was walking, and ends in front of the log facing the fire', () => {
    for (const { seat } of camps) {
      const { way, places } = walk(lane(9), seat);
      expect(way.there).toBe(true);
      expect(Math.hypot(places[0].x - lane(9).x, places[0].z - lane(9).z)).toBeLessThan(0.01);
      expect(Math.cos(places[0].heading - 0.4)).toBeGreaterThan(0.95);
      const end = places.at(-1)!;
      const stand = onTheSeat(seat, 0);
      expect(Math.hypot(end.x - stand.x, end.z - stand.z)).toBeLessThan(1e-6);
      expect(Math.cos(end.heading - seat.heading)).toBeCloseTo(1, 6);
    }
  });

  it('never goes over the log, nor through anything he would trip on', () => {
    const hit = new Set<string>();
    for (const { seat, props } of camps) {
      for (const short of [9, 4, 1]) {
        for (const { x, z } of walk(lane(short), seat).places) {
          const [dx, dz] = [x - seat.x, z - seat.z];
          const across = Math.abs(dx * Math.cos(seat.heading) - dz * Math.sin(seat.heading));
          const ahead = Math.abs(dx * Math.sin(seat.heading) + dz * Math.cos(seat.heading));
          if (across < SEAT_LOG_LENGTH_M / 2 + 0.1 && ahead < 0.2) hit.add('log');
          for (const prop of props) {
            if (prop.kind !== 'pebble' && Math.hypot(x - prop.x, z - prop.z) < prop.footprint) hit.add(prop.kind);
          }
        }
      }
    }
    expect([...hit]).toEqual([]);
  });

  it('walks, never faster than he walks, and is there within seven seconds', () => {
    let fastest = 0;
    for (const { seat } of camps) {
      const { places } = walk(lane(9), seat);
      expect(places.length * DT).toBeLessThan(7);
      for (let i = 1; i < places.length; i++) {
        fastest = Math.max(fastest, Math.hypot(places[i].x - places[i - 1].x, places[i].z - places[i - 1].z) / DT);
      }
    }
    expect(fastest).toBeLessThan(WALK_SPEED + 0.01);
  });

  it('sits down backwards onto the seat', () => {
    const { seat } = camps[0];
    expect(onTheSeat(seat, 1)).toEqual({ x: seat.x, z: seat.z });
    const { x, z } = onTheSeat(seat, 0);
    expect((x - seat.x) * Math.sin(seat.heading) + (z - seat.z) * Math.cos(seat.heading)).toBeCloseTo(STAND_AHEAD_M, 6);
  });
});

describe('the way in at the festival', () => {
  const nights = Array.from({ length: 200 }, (_, i) => {
    const camp = campfireLayout(1000 + i * 7919, 0.4);
    const { x, z, away } = festivalCentre(camp);
    // The stage is on the grounds' own axis, 4.9 m past their middle.
    return { camp, edge: festivalEdge(camp.fire, { x: x + Math.sin(away) * 4.9, z: z + Math.cos(away) * 4.9 }) };
  });

  it('ends on his feet, off the lane, looking up at the stage', () => {
    for (const { camp, edge } of nights) {
      const { way, places } = walk(lane(9), edge, true);
      expect(way.there).toBe(true);
      const end = places.at(-1)!;
      expect(Math.hypot(end.x - edge.x, end.z - edge.z)).toBeLessThan(1e-6);
      expect(Math.cos(end.heading - edge.heading)).toBeCloseTo(1, 6);
      expect(Math.abs(roadOffset(end.x, end.z, camp.heading))).toBeGreaterThan(2);
      expect(places.length * DT).toBeLessThan(7);
    }
  });

  it('comes near nothing on the way: he used to be stood in the lantern', () => {
    const hit = new Set<string>();
    for (const { camp, edge } of nights) {
      for (const short of [9, 4, 1]) {
        for (const { x, z } of walk(lane(short), edge, true).places) {
          if (Math.hypot(x - camp.seat.x, z - camp.seat.z) < SEAT_LOG_LENGTH_M / 2 + 0.25) hit.add('log');
          for (const prop of camp.props) {
            if (prop.kind !== 'pebble' && Math.hypot(x - prop.x, z - prop.z) < prop.footprint + 0.3) hit.add(prop.kind);
          }
        }
      }
    }
    expect([...hit]).toEqual([]);
  });
});
