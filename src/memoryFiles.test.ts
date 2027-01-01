import { describe, expect, it } from 'vitest';
import playtest from '../PLAYTEST.md?raw';
import roadmap from '../ROADMAP.md?raw';
import state from '../STATE.md?raw';

/**
 * Every run starts by reading these two files, so they have to stay readable.
 * They reached 1.2 MB between them before run 425. If this fails, move the
 * oldest entries to docs/archive/; don't raise the limit.
 */
const LIMIT_BYTES = 15_000;

const bytes = (text: string) => new TextEncoder().encode(text).length;

describe('the memory files', () => {
  it('stay short enough to read at the start of every run', () => {
    expect(bytes(state)).toBeGreaterThan(0);
    expect(bytes(state)).toBeLessThan(LIMIT_BYTES);
    expect(bytes(roadmap)).toBeGreaterThan(0);
    expect(bytes(roadmap)).toBeLessThan(LIMIT_BYTES);
  });

  it('keep at most 20 open tasks on the roadmap', () => {
    const tasks = roadmap.match(/^\| M\d+ \|/gm) ?? [];
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.length).toBeLessThanOrEqual(20);
  });

  // It held 155 questions before run 628, and nobody answered one. To ask something new, drop something.
  it('ask a person at most ten things', () => {
    const questions = playtest.match(/^- \[ \]/gm) ?? [];
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.length).toBeLessThanOrEqual(10);
  });
});
