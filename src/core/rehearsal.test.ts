import { describe, expect, it } from 'vitest';
import { rehearsalLine } from './rehearsal';

const BANNED = /\bfail|\blose|\blost\b|\bwrong\b|\bmiss(ed)?\b|streak|score|\btry again\b|\bbetter luck\b/i;

describe('rehearsalLine', () => {
  it('sings whole from memory at the top register', () => {
    expect(rehearsalLine('Twinkle Twinkle Little Star', 1)).toContain('from memory');
  });

  it('finds its way home in the middle register', () => {
    expect(rehearsalLine('Twinkle Twinkle Little Star', 0.5)).toContain('found its way home');
  });

  it('is kindest at the bottom, and says how tunes are learned', () => {
    const line = rehearsalLine('Twinkle Twinkle Little Star', 0.07);
    expect(line).toContain('stayed to help');
    expect(line).toContain('learned');
  });

  it('always names the song', () => {
    for (const hits of [0, 5, 14]) {
      expect(rehearsalLine('Ode to Joy', hits / 14)).toContain('Ode to Joy');
    }
  });

  it('never uses verdict vocabulary at any skill level', () => {
    for (let hits = 0; hits <= 14; hits++) {
      expect(rehearsalLine('London Bridge', hits / 14)).not.toMatch(BANNED);
    }
  });

  it('survives nonsense counts without arithmetic accidents', () => {
    expect(() => rehearsalLine('x', Number.NaN)).not.toThrow();
  });
});
