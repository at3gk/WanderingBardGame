import { describe, expect, it } from 'vitest';
import { pictureChoices, type PictureTier } from './pictureChoice';

const TIERS: readonly PictureTier[] = ['low', 'medium', 'high'];

describe('choosing the picture (M81)', () => {
  it('always marks exactly one, the one chosen', () => {
    for (const chosen of [null, ...TIERS]) {
      const marked = pictureChoices(chosen, chosen ?? 'medium', 'medium').filter((c) => c.now);
      expect(marked.map((c) => c.tier)).toEqual([chosen]);
    }
  });

  it('starts again only for a picture that would look different', () => {
    const restarts = (chosen: PictureTier | null, drawn: PictureTier, auto: PictureTier) =>
      pictureChoices(chosen, drawn, auto).filter((c) => c.restarts).map((c) => c.tier);
    expect(restarts(null, 'medium', 'medium')).toEqual(['low', 'high']);
    expect(restarts('medium', 'medium', 'medium')).toEqual(['low', 'high']);
    expect(restarts('high', 'high', 'low')).toEqual([null, 'low', 'medium']);
  });

  it('never offers to start again for the one in use, even when the next start would be plainer', () => {
    const now = pictureChoices(null, 'medium', 'low').find((c) => c.now);
    expect(now).toMatchObject({ restarts: false, label: 'Auto: chosen for you (Medium)' });
  });
});
