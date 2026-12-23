import { describe, expect, it } from 'vitest';
import config from '../capacitor.config.json';
import gradle from '../android/app/build.gradle?raw';
import manifest from '../android/app/src/main/AndroidManifest.xml?raw';

describe('the Android shell', () => {
  it('keeps the app id it will be published under, which can never change', () => {
    expect(config.appId).toBe('io.github.at3gk.wanderingbard');
    expect(gradle).toContain(`applicationId "${config.appId}"`);
  });

  it('packs the app build, not the web demo', () => {
    expect(config.webDir).toBe('dist-app');
  });

  it('asks for no permissions', () => {
    expect(manifest).not.toContain('<uses-permission');
  });
});
