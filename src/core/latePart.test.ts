import { afterEach, describe, expect, it, vi } from 'vitest';
import { LatePart } from './latePart';

afterEach(() => vi.useRealTimers());

const sources = import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true });

describe('the part that arrives late (run 577)', () => {
  it('is asked for once, however often', async () => {
    const load = vi.fn(async () => 'camp');
    const late = new LatePart(load);
    expect(late.here).toBeNull();
    const all = await Promise.all([late.fetch(), late.fetch()]);
    expect(all).toEqual(['camp', 'camp']);
    expect(late.here).toBe('camp');
    await late.fetch();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('is asked for again after a failure, but not every frame', async () => {
    vi.useFakeTimers();
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('camp');
    const late = new LatePart(load, 4000);
    await expect(late.fetch()).rejects.toThrow('offline');
    await expect(late.fetch()).rejects.toThrow('offline');
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(4001);
    await expect(late.fetch()).resolves.toBe('camp');
    expect(late.here).toBe('camp');
  });

  it('is imported as code by nothing in the first download', () => {
    const paths = [...sources['../late.ts'].matchAll(/from '([^']+)'/g)].map((m) => m[1].split('/').pop()!);
    expect(paths.length).toBeGreaterThan(6);
    for (const [file, source] of Object.entries(sources)) {
      if (file === '../late.ts') continue;
      for (const [line, path] of source.matchAll(/^(?:import|export)\s[^;]*?from '([^']+)';/gm)) {
        if (!paths.includes(path.split('/').pop()!)) continue;
        expect(line, `${file} pulls ${path} into the first download`).toMatch(/^(?:import|export) type /);
      }
    }
  });
});
