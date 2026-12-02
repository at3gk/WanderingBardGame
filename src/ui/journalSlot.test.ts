import { describe, expect, it } from 'vitest';
import { JournalSlot } from './journalSlot';

describe('JournalSlot', () => {
  it('shows a sayAfter line at once when nothing is up', () => {
    const slot = new JournalSlot();
    expect(slot.sayAfter('tap', 9)).toEqual({ kind: 'show', line: 'tap', holdSec: 9 });
    expect(slot.holdLeft).toBe(9);
    expect(slot.pending).toBeNull();
  });

  it('holds a sayAfter line until the current line ends (the greeting, then the instruction)', () => {
    const slot = new JournalSlot();
    slot.say(6); // greeting
    expect(slot.sayAfter('tap', 9)).toBeNull();
    expect(slot.tick(5)).toBeNull();
    expect(slot.tick(1.5)).toEqual({ kind: 'show', line: 'tap', holdSec: 9 });
    expect(slot.pending).toBeNull();
    expect(slot.tick(8.9)).toBeNull();
    expect(slot.tick(0.2)).toEqual({ kind: 'hide' });
    expect(slot.tick(1)).toBeNull();
  });

  it('keeps the waiting line when a later say replaces the current one', () => {
    const slot = new JournalSlot();
    slot.say(6);
    slot.sayAfter('tap', 9);
    slot.say(4); // another line lands inside the greeting's hold
    expect(slot.pending?.line).toBe('tap');
    expect(slot.tick(3)).toBeNull();
    expect(slot.tick(2)).toEqual({ kind: 'show', line: 'tap', holdSec: 9 });
  });

  it('is one slot, not a queue: a second sayAfter replaces the first', () => {
    const slot = new JournalSlot();
    slot.say(2);
    slot.sayAfter('a', 3);
    slot.sayAfter('b', 3);
    expect(slot.tick(3)).toEqual({ kind: 'show', line: 'b', holdSec: 3 });
    expect(slot.tick(4)).toEqual({ kind: 'hide' });
  });

  it('brings the waiting line up on the tick after an early clear', () => {
    const slot = new JournalSlot();
    slot.say(6);
    slot.sayAfter('tap', 9);
    slot.clear();
    expect(slot.tick(0)).toEqual({ kind: 'show', line: 'tap', holdSec: 9 });
  });

  it('floors holds and ignores bad dt', () => {
    const slot = new JournalSlot();
    expect(slot.say(0)).toBe(0.5);
    expect(slot.tick(Number.NaN)).toBeNull();
    expect(slot.tick(-1)).toBeNull();
    expect(slot.holdLeft).toBe(0.5);
    expect(slot.tick(0.5)).toEqual({ kind: 'hide' });
  });
});
