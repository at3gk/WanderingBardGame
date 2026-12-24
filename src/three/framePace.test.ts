import { describe, expect, it } from 'vitest';
import { CALM_AFTER_MS, FramePace, REST_MS, type Looking } from './framePace';

/**
 * A pretend phone: a screen that refreshes at `hz`, and a picture that takes
 * `costMs` to draw, so the next refresh it can answer is the first one after.
 */
class Phone {
  readonly pace = new FramePace();
  private nowMs = 1000;
  constructor(readonly hz: number, public costMs = 4) {}

  run(seconds: number, looking: Looking = 'moving') {
    const gap = 1000 / this.hz;
    const end = this.nowMs + seconds * 1000;
    const drawn: number[] = [];
    let thought = 0;
    while (this.nowMs < end) {
      const due = this.pace.due(this.nowMs + Math.sin(this.nowMs) * 0.3, looking);
      if (due === 'draw') drawn.push(this.nowMs);
      if (due !== 'wait') thought++;
      const busy = due === 'draw' ? this.costMs : 0.5;
      this.nowMs += Math.max(1, Math.ceil(busy / gap)) * gap;
    }
    const gaps = drawn.slice(1).map((t, i) => t - drawn[i]);
    return { fps: drawn.length / seconds, thinks: thought / seconds, gaps };
  }
}

describe('FramePace', () => {
  it.each([[60, 60], [90, 45], [120, 60], [144, 72], [30, 30]])(
    'a %i Hz screen gets %i evenly spaced frames a second',
    (hz, fps) => {
      const phone = new Phone(hz);
      phone.run(2); // learning the screen
      const { fps: got, gaps } = phone.run(10);
      expect(got).toBeCloseTo(fps, 0);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
    },
  );

  it.each([60, 90, 120])('rests at 30 on a %i Hz screen once calm has lasted, and wakes at once', (hz) => {
    const phone = new Phone(hz);
    const walking = (phone.run(4), phone.run(4).fps);
    expect(phone.run(CALM_AFTER_MS / 1000, 'calm').fps).toBeCloseTo(walking, 0);
    expect(phone.run(10, 'calm').fps).toBeCloseTo(30, 0);
    expect(phone.pace.due(1e6, 'moving')).toBe('draw');
    expect(phone.pace.due(1e6 + 1000 / hz, 'calm')).not.toBe('think');
  });

  it('behind a covering screen it thinks at 30 and draws once a second', () => {
    const phone = new Phone(60);
    phone.run(5, 'covered');
    const { fps, thinks } = phone.run(10, 'covered');
    expect(fps).toBeLessThan(1.5);
    expect(thinks).toBeCloseTo(30, 0);
  });

  it('a phone that swings between 60 and 30 is held at a steady 30', () => {
    const phone = new Phone(60);
    phone.run(2);
    // Every other picture is too dear.
    for (let i = 0; i < 400; i++) {
      phone.costMs = i % 2 ? 20 : 10;
      phone.run(1 / 30);
    }
    expect(phone.pace.halved).toBe(true);
    phone.costMs = 20;
    const { fps, gaps } = phone.run(5);
    expect(fps).toBeCloseTo(30, 0);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1);
    expect(phone.pace.struggling).toBe(false);
  });

  it('one bad second is not a slow phone', () => {
    const phone = new Phone(60);
    phone.run(5);
    phone.costMs = 45;
    phone.run(1);
    phone.costMs = 8;
    phone.run(20);
    expect(phone.pace.halved).toBe(false);
  });

  it('tries 60 again after a real rest, not after a glance at the songbook', () => {
    const phone = new Phone(60, 20);
    phone.run(15);
    expect(phone.pace.halved).toBe(true);
    phone.run(5, 'calm');
    phone.run(1);
    expect(phone.pace.halved).toBe(true);
    phone.run(REST_MS / 1000 + 1, 'calm');
    phone.costMs = 8;
    phone.run(20);
    expect(phone.pace.halved).toBe(false);
  });

  it('says so when even 30 is out of reach, after 40 s and no sooner', () => {
    const phone = new Phone(60, 60);
    phone.run(35);
    expect(phone.pace.struggling).toBe(false);
    phone.run(15);
    expect(phone.pace.struggling).toBe(true);
  });

  it('time away from the screen counts for nothing', () => {
    const phone = new Phone(60);
    for (let i = 0; i < 40; i++) {
      phone.run(2);
      phone.pace.interrupted();
      phone.pace.due(1e7 + i * 1e5, 'moving');
      phone.pace.interrupted();
    }
    expect(phone.pace.halved).toBe(false);
  });
});
