import { describe, expect, it } from 'vitest';
import { applyAudioSession, type NavigatorWithAudioSession } from './audioSession';

describe('applyAudioSession', () => {
  it('sets type to "playback" and reports success when the API exists', () => {
    const nav: NavigatorWithAudioSession = { audioSession: { type: 'auto' } };
    expect(applyAudioSession(nav)).toBe(true);
    expect(nav.audioSession?.type).toBe('playback');
  });

  it('is a no-op and reports false when the API is absent', () => {
    const nav: NavigatorWithAudioSession = {};
    expect(applyAudioSession(nav)).toBe(false);
    expect(nav.audioSession).toBeUndefined();
  });

  it('overwrites a type the page (or another script) already set', () => {
    const nav: NavigatorWithAudioSession = { audioSession: { type: 'ambient' } };
    applyAudioSession(nav);
    expect(nav.audioSession?.type).toBe('playback');
  });

  it('lets other music play on while the game is switched to silent', () => {
    const nav: NavigatorWithAudioSession = { audioSession: { type: 'playback' } };
    applyAudioSession(nav, false);
    expect(nav.audioSession?.type).toBe('ambient');
  });
});
