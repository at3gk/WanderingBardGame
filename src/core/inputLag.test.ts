import { describe, expect, it } from 'vitest';
import { IMPLAUSIBLE_INPUT_LAG_MS, inputLagMs, MAX_INPUT_LAG_MS } from './inputLag';

describe('inputLagMs', () => {
  it('is the time the event waited in the queue', () => {
    expect(inputLagMs(1000, 990)).toBe(10);
    expect(inputLagMs(5074.5, 5000)).toBe(74.5);
  });

  it('is 0 when the handler ran the moment the finger landed', () => {
    expect(inputLagMs(1000, 1000)).toBe(0);
  });

  it('clamps a real stall to the maximum', () => {
    expect(inputLagMs(1000 + MAX_INPUT_LAG_MS, 1000)).toBe(MAX_INPUT_LAG_MS);
    expect(inputLagMs(1530, 1000)).toBe(MAX_INPUT_LAG_MS);
    expect(inputLagMs(1000 + IMPLAUSIBLE_INPUT_LAG_MS, 1000)).toBe(MAX_INPUT_LAG_MS);
  });

  it('reads 0 for a gap too large to be queue time', () => {
    expect(inputLagMs(1000 + IMPLAUSIBLE_INPUT_LAG_MS + 1, 1000)).toBe(0);
    // An older engine's epoch-based timeStamp against performance.now().
    expect(inputLagMs(5000, 1_764_547_200_000)).toBe(0);
    expect(inputLagMs(1_764_547_200_000, 5000)).toBe(0);
  });

  it('reads 0 for a negative gap', () => {
    expect(inputLagMs(990, 1000)).toBe(0);
  });

  it('reads 0 when either number is not finite', () => {
    expect(inputLagMs(NaN, 1000)).toBe(0);
    expect(inputLagMs(1000, NaN)).toBe(0);
    expect(inputLagMs(Infinity, 1000)).toBe(0);
    expect(inputLagMs(1000, -Infinity)).toBe(0);
  });

  it('keeps the clamp inside the plausibility bound', () => {
    expect(MAX_INPUT_LAG_MS).toBeLessThan(IMPLAUSIBLE_INPUT_LAG_MS);
  });
});
