import { describe, expect, it } from 'vitest';
import { heardOffsetSec, MAX_HEARD_OFFSET_SEC } from './heardClock';

describe('heardOffsetSec', () => {
  it('uses outputLatency when the engine reports one', () => {
    expect(heardOffsetSec({ outputLatency: 0.032, baseLatency: 0.01 })).toBe(0.032);
  });

  it('falls back to baseLatency when outputLatency is missing or zero', () => {
    expect(heardOffsetSec({ baseLatency: 0.01 })).toBe(0.01);
    expect(heardOffsetSec({ outputLatency: 0, baseLatency: 0.01 })).toBe(0.01);
  });

  it('is 0 when neither number is usable', () => {
    expect(heardOffsetSec({})).toBe(0);
    expect(heardOffsetSec({ outputLatency: 0, baseLatency: 0 })).toBe(0);
    expect(heardOffsetSec(null)).toBe(0);
    expect(heardOffsetSec(undefined)).toBe(0);
  });

  it('ignores non-finite and negative reports', () => {
    expect(heardOffsetSec({ outputLatency: NaN, baseLatency: 0.012 })).toBe(0.012);
    expect(heardOffsetSec({ outputLatency: Infinity, baseLatency: 0.012 })).toBe(0.012);
    expect(heardOffsetSec({ outputLatency: -0.1, baseLatency: -0.2 })).toBe(0);
    expect(heardOffsetSec({ baseLatency: NaN })).toBe(0);
  });

  it('clamps a bogus large report to the ceiling', () => {
    expect(heardOffsetSec({ outputLatency: 4 })).toBe(MAX_HEARD_OFFSET_SEC);
    expect(heardOffsetSec({ baseLatency: 1 })).toBe(MAX_HEARD_OFFSET_SEC);
    expect(MAX_HEARD_OFFSET_SEC).toBe(0.3);
  });

  it('passes Bluetooth-sized latencies through unchanged', () => {
    expect(heardOffsetSec({ outputLatency: 0.2 })).toBe(0.2);
  });
});
