import { describe, expect, it } from 'vitest';
import { OWED_MS, SAME_TOUCH_MS, TouchLedger } from './helperTap';

function tapped(...taps: Array<[number, number]>): TouchLedger {
  const ledger = new TouchLedger();
  for (const [at, id] of taps) {
    ledger.down({ at, id });
    ledger.up({ at: at + 60, id });
  }
  return ledger;
}

describe('TouchLedger', () => {
  it('leaves a finger its own click, so no note is played twice', () => {
    expect(tapped([5000, 7]).isHelperClick({ at: 5060 })).toBe(false);
    expect(tapped([5000, 7]).isHelperClick({ at: 9000, id: 7 })).toBe(false);
  });

  it('still knows it when a stalled phone sends it seconds late, with no number (run 455)', () => {
    expect(tapped([5000, 7]).isHelperClick({ at: 5060 + SAME_TOUCH_MS + 1500 })).toBe(false);
  });

  it('settles several late clicks, one a touch, whatever was touched since', () => {
    const ledger = tapped([1000, 1], [1400, 2], [1800, 3]);
    for (const id of [1, 2, 3]) expect(ledger.isHelperClick({ at: 4200, id })).toBe(false);
    expect(ledger.isHelperClick({ at: 4200 })).toBe(true);
  });

  it('answers a click no finger came before', () => {
    expect(new TouchLedger().isHelperClick({ at: 10, id: -1 })).toBe(true);
    expect(tapped([5000, 7]).isHelperClick({ at: 5061 + OWED_MS })).toBe(true);
  });

  it('expects no click from a touch the browser took away', () => {
    const ledger = new TouchLedger();
    ledger.down({ at: 1000, id: 4 });
    ledger.cancel({ at: 1100, id: 4 });
    expect(ledger.isHelperClick({ at: 1101 + SAME_TOUCH_MS })).toBe(true);
  });

  it('hears two quick presses by a helper as two', () => {
    const ledger = tapped([1000, 0]);
    ledger.clear();
    expect(ledger.isHelperClick({ at: 1070 })).toBe(true);
  });
});
