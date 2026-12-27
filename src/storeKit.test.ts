import { describe, expect, it } from 'vitest';
import privacy from '../public/privacy.html?raw';
import listing from '../docs/store/listing.md?raw';
import forms from '../docs/store/forms.md?raw';
import gradle from '../android/variables.gradle?raw';
import icon from '../docs/store/art/icon.svg?raw';
import androidMark from '../android/app/src/main/res/drawable/ic_launcher_foreground.xml?raw';
import androidSky from '../android/app/src/main/res/drawable/ic_launcher_background.xml?raw';
import { BOOK_TWO_SONGS, SONGS } from './core/songs';

/** The words under one heading of the listing. */
function part(heading: string): string {
  const found = listing.split(/^## /m).find((p) => p.startsWith(`${heading}\n`));
  if (!found) throw new Error(`the listing has no "${heading}"`);
  return found.slice(heading.length).trim();
}

describe('the store listing', () => {
  it('fits the boxes the stores give it', () => {
    expect(part('App name').length).toBeLessThanOrEqual(30);
    expect(part('App Store subtitle').length).toBeLessThanOrEqual(30);
    expect(part('Short description').length).toBeLessThanOrEqual(80);
    expect(part('Full description').length).toBeLessThanOrEqual(4000);
    const keywords = listing.match(/App Store keywords .*?: (.+)/)![1]!;
    expect(keywords.length).toBeLessThanOrEqual(100);
  });

  it('promises only what the game does', () => {
    const said = `${part('Short description')} ${part('Full description')}`;
    expect(said.match(/teach\w*/gi)).toEqual(['teach']);
    expect(said).toContain('designed to teach');
    expect(new Set([...SONGS, ...BOOK_TWO_SONGS]).size, 'the listing says nineteen songs').toBe(19);
  });
});

describe('the store forms', () => {
  it('give the target API level the app is built for', () => {
    const target = gradle.match(/targetSdkVersion = (\d+)/)![1];
    expect(forms).toContain(`| Target API level | ${target} |`);
  });
});

describe('the privacy page', () => {
  it('loads nothing and runs nothing', () => {
    expect(privacy).not.toMatch(/<script|<img|<iframe|<link|@import|url\(/i);
  });
});

describe('the icon', () => {
  it('is the same drawing on Android as everywhere else', () => {
    const paths = (from: string, attribute: string) =>
      [...from.matchAll(new RegExp(` ${attribute}="(M[^"]+)"`, 'g'))].map((m) => m[1]);
    const drawn = paths(icon, 'd');
    expect(drawn.length).toBeGreaterThan(5);
    expect(paths(androidSky + androidMark, 'android:pathData'), 'run tools/make-icons.mjs').toEqual(drawn);
  });
});
