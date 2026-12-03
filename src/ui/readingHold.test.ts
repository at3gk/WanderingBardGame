import { describe, expect, it } from 'vitest';
import { READING_CAP_SEC, readingHoldSec, wordCount } from './readingHold';

const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

describe('wordCount', () => {
  it('counts whitespace-separated runs', () => {
    expect(wordCount('  The road  goes\non ♪ ')).toBe(5);
  });
  it('reads empty, whitespace and non-strings as 0', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   \n\t')).toBe(0);
    expect(wordCount(undefined)).toBe(0);
    expect(wordCount(42)).toBe(0);
  });
});

describe('readingHoldSec', () => {
  it('a short title keeps its floor', () => {
    expect(readingHoldSec('Ode to Joy ♪', 4)).toBe(4);
  });

  it('the 21-word walk instruction keeps its 9 s', () => {
    expect(readingHoldSec(words(21), 9)).toBe(9);
  });

  it('a 48-word busk closing line gets at least 14 s', () => {
    const hold = readingHoldSec(words(48), 9);
    expect(hold).toBeGreaterThanOrEqual(14);
    expect(hold).toBeLessThanOrEqual(READING_CAP_SEC);
  });

  it('grows with length until the cap', () => {
    expect(readingHoldSec(words(40), 0)).toBeLessThan(readingHoldSec(words(48), 0));
    expect(readingHoldSec(words(500), 9)).toBe(READING_CAP_SEC);
  });

  it('never cuts a floor longer than the cap', () => {
    expect(readingHoldSec(words(500), 30)).toBe(30);
  });

  it('empty, whitespace or non-string lines read the floor', () => {
    expect(readingHoldSec('', 6)).toBe(6);
    expect(readingHoldSec('   ', 6)).toBe(6);
    expect(readingHoldSec(null, 6)).toBe(6);
    expect(readingHoldSec(undefined, 3)).toBe(3);
  });

  it('a bad floor reads 0', () => {
    expect(readingHoldSec('', Number.NaN)).toBe(0);
    expect(readingHoldSec('', -5)).toBe(0);
    expect(readingHoldSec('', Infinity)).toBe(0);
    expect(readingHoldSec(words(3), Number.NaN)).toBeGreaterThan(0);
  });
});
