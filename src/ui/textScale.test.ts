import { describe, expect, it } from 'vitest';
import { TEXT_SCALE_MAX, textScaleOf, type } from './textScale';

describe('textScaleOf', () => {
  it('follows the phone, up to what a phone screen can hold', () => {
    expect(textScaleOf(1.3)).toBe(1.3);
    expect(textScaleOf(2)).toBe(TEXT_SCALE_MAX);
  });
  it('never shrinks the words, and survives nonsense', () => {
    for (const bad of [0.85, 0, -1, NaN, undefined, '1.3', Infinity]) expect(textScaleOf(bad)).toBe(1);
  });
  it('leaves type alone where nobody asked', () => {
    expect(type(17)).toBe('17px');
  });
});
