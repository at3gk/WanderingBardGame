import { describe, expect, it } from 'vitest';
import { Attention } from './attention';

/** Plays a string: h a hit in time, l a late one, . a tap on nothing. 300 ms apart. Returns the hits that count. */
function play(taps: string, attention = new Attention()): string {
  let at = 0;
  let counted = '';
  for (const tap of taps) {
    at += 300;
    if (tap === '.') attention.stray(at);
    else counted += attention.hit(tap === 'l' ? 'late' : 'good', at) ? 'y' : 'n';
  }
  return counted;
}

describe('which hits count as learning', () => {
  it('counts a tune played in time, from the first note', () => {
    expect(play('hhhhhhhh')).toBe('yyyyyyyy');
  });

  it('forgives one stray tap', () => {
    expect(play('hh.hhhh')).toBe('yyyyyy');
  });

  it('counts nothing once a thumb is drumming', () => {
    expect(play('.h.h.h..h.h')).toBe('ynnnn');
  });

  it('forgets a wild moment within a few notes of real playing', () => {
    expect(play('......hhhhhhhhhh')).toBe('nnnnnnyyyy');
  });

  it('does not count a late answer, or hold it against the next note', () => {
    expect(play('hlhlh')).toBe('ynyny');
  });

  it('takes a thumb bouncing on each note for one tap', () => {
    const attention = new Attention();
    for (let i = 0; i < 12; i++) {
      expect(attention.hit('perfect', i * 600)).toBe(true);
      attention.stray(i * 600 + 80);
    }
  });

  it('blames a note that went by only on somebody who was playing', () => {
    const attention = new Attention();
    expect(attention.passed(0)).toBe(false);
    attention.hit('good', 1000);
    expect(attention.passed(2000)).toBe(true);
    expect(attention.passed(9000)).toBe(false);
  });

  it('takes one bounce a hit, so very fast drumming is still drumming', () => {
    const attention = new Attention();
    let counted = 0;
    for (let i = 0; i < 12; i++) {
      if (attention.hit('perfect', i * 600)) counted++;
      for (let extra = 1; extra <= 5; extra++) attention.stray(i * 600 + extra * 90);
    }
    expect(counted).toBe(1);
  });
});
