import { describe, expect, it } from 'vitest';
import { handOver, toBase64, type PhoneFiles } from './phoneFiles';

function fakePhone() {
  const calls: string[][] = [];
  const phone: PhoneFiles = {
    keep: (...args) => void calls.push(['keep', ...args]),
    send: (...args) => void calls.push(['send', ...args]),
  };
  return { phone, calls };
}

describe('handing a file to the phone', () => {
  it('asks where to keep a walk, letters outside ASCII and all', async () => {
    const { phone, calls } = fakePhone();
    const text = '{"title":"Für Élise ♪"}';
    expect(await handOver('keep', 'walk.json', new Blob([text]), phone)).toBe('phone');
    const [how, name, data] = calls[0];
    expect([how, name]).toEqual(['keep', 'walk.json']);
    expect(Buffer.from(data, 'base64').toString('utf8')).toBe(text);
  });

  it('sends a postcard as the picture it is', async () => {
    const { phone, calls } = fakePhone();
    await handOver('send', 'card.png', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), phone);
    expect(calls).toEqual([['send', 'card.png', 'image/png', 'AQID']]);
  });

  it('carries a file as big as a postcard', () => {
    const big = new Uint8Array(3_000_001).map((_, i) => i % 251);
    expect(Buffer.from(toBase64(big), 'base64').equals(Buffer.from(big))).toBe(true);
  });
});
