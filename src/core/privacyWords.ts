/**
 * The privacy page's words, for reading inside the game (ROADMAP M27).
 *
 * Apple wants them easy to find in the app, and a game for children may not
 * link out, so the songbook shows them itself. There is one copy of the words,
 * `public/privacy.html`: this only takes them off that page. It reads our own
 * file and no other, which is why it can be this simple.
 */
export interface Passage {
  kind: 'title' | 'heading' | 'text';
  text: string;
}

export function passagesOf(html: string): Passage[] {
  const main = /<main>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';
  return [...main.matchAll(/<(h1|h2|p)>([\s\S]*?)<\/\1>/g)].map(([, tag, inside]) => ({
    kind: tag === 'h1' ? 'title' : tag === 'h2' ? 'heading' : 'text',
    text: plain(inside!),
  }));
}

/** A link can't be followed here, so its address is written out after its words. */
function plain(inside: string): string {
  return inside
    .replace(/<a href="(?:https:\/\/)?([^"]+)">([\s\S]*?)<\/a>/g, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
