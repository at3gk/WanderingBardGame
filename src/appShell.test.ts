import { describe, expect, it } from 'vitest';
import config from '../capacitor.config.json';
import gradle from '../android/app/build.gradle?raw';
import xcode from '../ios/App/App.xcodeproj/project.pbxproj?raw';
import iosShell from '../ios/App/App/BardViewController.swift?raw';
import androidShell from '../android/app/src/main/java/io/github/at3gk/wanderingbard/MainActivity.java?raw';
import sendIphone from '../.github/workflows/ios-release.yml?raw';
import plist from '../ios/App/App/Info.plist?raw';
import manifest from '../android/app/src/main/AndroidManifest.xml?raw';

describe('the Android shell', () => {
  it('keeps the app id it will be published under, which can never change', () => {
    expect(config.appId).toBe('io.github.at3gk.wanderingbard');
    expect(gradle).toContain(`applicationId "${config.appId}"`);
  });

  it('packs the app build, not the web demo', () => {
    expect(config.webDir).toBe('dist-app');
  });

  it('is a game to the phone, and takes turns with other apps to be heard', () => {
    expect(manifest).toContain('android:appCategory="game"');
    expect(androidShell).toContain('"BardSound"');
  });

  it('asks for no permissions', () => {
    expect(manifest).not.toContain('<uses-permission');
  });
});

describe('a release', () => {
  it('has the same version number on both phones', () => {
    const version = gradle.match(/versionName "([\d.]+)"/)![1];
    const apple = [...xcode.matchAll(/MARKETING_VERSION = ([\d.]+);/g)].map((m) => m[1]);
    expect(new Set(apple)).toEqual(new Set([version]));
  });

  it('is never signed with the test key, which anyone can read', () => {
    const release = gradle.slice(gradle.indexOf('        release {'));
    expect(release).not.toContain('signingConfig');
  });

  it('goes to Apple only when the human presses the button', () => {
    const when = sendIphone.match(/^on:\n((?: .*\n)+)/m)![1]!;
    expect(when.trim()).toBe('workflow_dispatch:');
  });
});

describe('the iPhone shell', () => {
  it('has the same app id', () => {
    const ids = [...xcode.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([\w.]+);/g)].map((m) => m[1]);
    expect(ids.filter((id) => id === config.appId)).toHaveLength(2);
    expect(ids.every((id) => id === config.appId || id === `${config.appId}.smoke`)).toBe(true);
  });

  it('gives the game every part the Android shell gives it', () => {
    const parts = [...androidShell.matchAll(/addJavascriptInterface\(.*"(\w+)"\)/g)].map((m) => m[1]);
    expect(parts.length).toBeGreaterThanOrEqual(5);
    // Safari's engine passes "Reduce Motion" on to an open page by itself; Android's does not.
    // And it takes turns with other apps' sound (src/audio/audioSession.ts).
    for (const part of parts.filter((p) => p !== 'BardMotion' && p !== 'BardSound')) expect(iosShell).toContain(`window.${part} = {`);
  });

  it('asks for nothing but a place for a postcard, and only when one is saved', () => {
    const asked = [...plist.matchAll(/NS\w+UsageDescription/g)].map((m) => m[0]);
    expect(asked).toEqual(['NSPhotoLibraryAddUsageDescription']);
  });
});
