import { describe, expect, it } from 'vitest';
import page from '../../public/privacy.html?raw';
import { passagesOf } from './privacyWords';

describe('the privacy words in the songbook (M27)', () => {
  const words = passagesOf(page);

  it('are the whole page and nothing but its words', () => {
    const all = words.map((w) => w.text).join(' ').replace(/ \([^ )]+\)/g, '');
    const main = page.split('<main>')[1]!.split('</main>')[0]!;
    const letters = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
    expect(letters(all)).toBe(letters(main));
    expect(words[0]!.kind).toBe('title');
    expect(words.filter((w) => w.kind === 'heading').length).toBe(page.match(/<h2>/g)!.length);
    // An entity would be shown as it is spelt.
    expect(all).not.toMatch(/[<>]|&\w+;/);
  });

  it('spell out where a link went, since nothing in the app may open one', () => {
    const links = [...page.matchAll(/href="https:\/\/([^"]+)"/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(words.some((w) => w.text.includes(`(${link})`))).toBe(true);
  });

  it('make nothing of a page they do not know', () => {
    expect(passagesOf('')).toEqual([]);
  });
});
