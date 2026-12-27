import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A page: what its browser says, what the shell says (if there is one), and coming back to it. */
async function page(browser: boolean, shell?: () => unknown) {
  const back = new EventTarget();
  vi.stubGlobal('document', back);
  vi.stubGlobal('window', Object.assign(new EventTarget(), { matchMedia: () => ({ matches: browser }) }));
  if (shell) vi.stubGlobal('BardMotion', { less: shell });
  const { wantsCalm } = await import('./calm');
  return { wantsCalm, comeBack: () => back.dispatchEvent(new Event('visibilitychange')) };
}

describe('wantsCalm', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it('is what the browser says where there is no shell to ask', async () => {
    expect((await page(true)).wantsCalm()).toBe(true);
    vi.resetModules();
    expect((await page(false)).wantsCalm()).toBe(false);
  });

  it('hears of a setting changed while the game was away, on and off again', async () => {
    let less = false;
    const { wantsCalm, comeBack } = await page(false, () => less);
    expect(wantsCalm()).toBe(false);
    less = true;
    comeBack();
    expect(wantsCalm()).toBe(true);
    less = false;
    comeBack();
    expect(wantsCalm()).toBe(false);
  });

  it('believes the phone over a web view that still says what was so at the start', async () => {
    expect((await page(true, () => false)).wantsCalm()).toBe(false);
  });

  it('asks the phone once, not at every frame', async () => {
    const shell = vi.fn(() => true);
    const { wantsCalm } = await page(false, shell);
    for (let i = 0; i < 100; i++) wantsCalm();
    expect(shell).toHaveBeenCalledTimes(1);
  });

  it('falls back to the browser when the shell cannot say', async () => {
    const { wantsCalm } = await page(true, () => { throw new Error('gone'); });
    expect(wantsCalm()).toBe(true);
  });
});
