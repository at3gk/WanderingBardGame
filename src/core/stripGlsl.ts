/**
 * Takes the comments and indentation out of shaders as the build runs
 * (run 477). The minifier can't: to it a shader is a string. Ours explain
 * themselves at length, and a new player was downloading every word (about
 * 50 kB of a 350 kB game, on the slowest second there is) for the phone's
 * shader compiler to throw away.
 *
 * Only templates marked `glsl` are touched. Used by vite.config.ts; nothing
 * in the game imports it.
 */
const MARK = '/* glsl */ `';

export function stripGlsl(source: string): string {
  let out = '';
  let at = 0;
  for (;;) {
    const found = source.indexOf(MARK, at);
    if (found < 0) return out + source.slice(at);
    const start = found + MARK.length;
    out += source.slice(at, start);
    const [body, end] = stripBody(source, start);
    out += body;
    at = end;
  }
}

/** The template from `start` to its closing backtick, stripped, and where that backtick is. */
function stripBody(source: string, start: number): [string, number] {
  let out = '';
  let i = start;
  while (i < source.length) {
    const two = source.slice(i, i + 2);
    if (source[i] === '`') return [tidyLines(out), i];
    if (two === '//' || two === '/*') {
      const line = two === '//';
      i += 2;
      while (i < source.length && (line ? source[i] !== '\n' : source.slice(i, i + 2) !== '*/')) {
        if (source[i] === '\\') i += 1;
        else if (source[i] === '`') {
          // The comment is the template's last line.
          if (line) break;
          throw new Error('stripGlsl: a shader ends inside a comment');
        } else if (source.slice(i, i + 2) === '${') {
          throw new Error('stripGlsl: a value is put into a shader comment');
        }
        i += 1;
      }
      // A comment separates words, as a space does.
      if (!line) {
        out += ' ';
        i += 2;
      }
    } else if (two === '${') {
      const end = source.indexOf('}', i);
      const value = source.slice(i, end + 1);
      if (/[`{]/.test(value.slice(2))) throw new Error(`stripGlsl: keep the value simple: ${value}`);
      out += value;
      i = end + 1;
    } else {
      const step = source[i] === '\\' ? 2 : 1;
      out += source.slice(i, i + step);
      i += step;
    }
  }
  throw new Error('stripGlsl: a shader has no closing backtick');
}

/** Line breaks stay, because a `#define` ends at one. */
function tidyLines(body: string): string {
  return body
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{2,}/g, '\n');
}
