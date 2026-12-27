import { describe, expect, it } from 'vitest';
import { stripGlsl } from './stripGlsl';

const sources = import.meta.glob<string>(['../three/**/*.ts', '!../three/**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
const shader = (body: string) => 'const A = /* glsl */ `' + body + '`; // kept';

describe('shaders without their comments (run 477)', () => {
  it('drops comments and indentation, and keeps every line that means something', () => {
    expect(stripGlsl(shader('\n  // why\n  #define X 1 // one\n\n  float a = b /* c */ / d;\n'))).toBe(
      shader('\n#define X 1\nfloat a = b   / d;\n'),
    );
  });

  it('keeps values, other templates and ordinary code as they are', () => {
    const text = 'const B = `// not a shader`; // a note\n';
    expect(stripGlsl(text)).toBe(text);
    expect(stripGlsl(shader('float a = ${n.toFixed(1)}; // b'))).toBe(shader('float a = ${n.toFixed(1)}; '));
  });

  it('reads past an escaped backtick in a comment', () => {
    expect(stripGlsl(shader('a; // the \\`fog\\` one\nb;'))).toBe(shader('a;\nb;'));
  });

  it('stops the build rather than guess', () => {
    expect(() => stripGlsl(shader('a; // ${n}\n'))).toThrow();
    expect(() => stripGlsl(shader('a; /* open '))).toThrow();
    expect(() => stripGlsl('/* glsl */ `a;')).toThrow();
  });

  it("changes nothing the compiler reads in any of the game's shaders", () => {
    let seen = 0;
    for (const [file, source] of Object.entries(sources)) {
      if (!source.includes('/* glsl */ `')) continue;
      const bodies = (s: string) =>
        [...s.matchAll(/\/\* glsl \*\/ `((?:[^`\\]|\\.)*)`/g)].map((m) => m[1]);
      const words = (body: string) =>
        body.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, '').split(/\s+/).filter(Boolean);
      const [before, after] = [bodies(source), bodies(stripGlsl(source))];
      expect(after.length, file).toBe(before.length);
      after.forEach((body, i) => {
        expect(body, file).not.toMatch(/\/\/|\/\*/);
        expect(body.split(/\s+/).filter(Boolean), file).toEqual(words(before[i]));
        const directives = (s: string) => s.split('\n').filter((l) => l.trim().startsWith('#')).length;
        expect(directives(body), file).toBe(directives(before[i]));
        seen += 1;
      });
    }
    expect(seen).toBeGreaterThan(20);
  });
});
