import { describe, expect, it } from 'vitest';
import { campfirePage, UNLOCK_KIND } from './campfirePage';
import { FIRE_SKY_LINES, fireSky } from './fireSky';
import { INSTRUMENTS } from './instruments';
import { createJourney, enterPhase, FESTIVAL_LEGS, recordEntry, type JourneyState } from './journey';

const at = (campfires: number, legIndex = 0) => fireSky({ campfires, legIndex });

function atFire(campfires: number, entries: Array<{ kind: string; line: string }> = []): JourneyState {
  let j: JourneyState = { ...createJourney('2026-12-27', 600), phase: 'walking', s: 600, campfires: campfires - 1 };
  for (const entry of entries) j = recordEntry(j, entry);
  return enterPhase(j, 'resting');
}

describe('fireSky (M75)', () => {
  it('shows both skies, twice each, before the festival, and never on two nights running', () => {
    const fires = Array.from({ length: FESTIVAL_LEGS }, (_, i) => i + 1);
    expect(fires.filter((n) => at(n)).map((n) => [n, at(n)])).toEqual([
      [3, 'moon'],
      [5, 'green'],
      [8, 'moon'],
      [11, 'green'],
    ]);
  });

  it('keeps coming, both of them, after the festival', () => {
    const later = Array.from({ length: 24 }, (_, i) => at(i + 14)).filter(Boolean);
    expect(later.length).toBe(8);
    expect(new Set(later).size).toBe(2);
  });

  it('never shares a fire with an instrument, nor the first fire or the festival with anything', () => {
    for (const { fire } of INSTRUMENTS) expect(at(fire)).toBeNull();
    expect(at(1)).toBeNull();
    expect(at(FESTIVAL_LEGS)).toBeNull();
  });

  it('stays away from a fire that is reached at dawn', () => {
    for (let n = 0; n < 40; n++) expect(at(n, 1)).toBeNull();
  });

  it('is the one story on that night’s page, with a picture', () => {
    const page = campfirePage(atFire(3, [{ kind: 'busk', line: 'A square, and a hat that filled.' }]));
    expect(page.moments.map((m) => [m.text, m.gift])).toEqual([[FIRE_SKY_LINES.moon, 'moon']]);
    expect(campfirePage(atFire(4)).moments.some((m) => m.kind === 'sky')).toBe(false);
  });

  it('costs nothing that was found that day its place', () => {
    const lute = INSTRUMENTS[0].name;
    const found = Array.from({ length: 3 }, (_, i) => ({ kind: UNLOCK_KIND, line: `A ${lute} ${i}` }));
    expect(campfirePage(atFire(5, found)).moments.map((m) => m.kind)).toEqual([UNLOCK_KIND, UNLOCK_KIND, UNLOCK_KIND, 'sky']);
  });
});
