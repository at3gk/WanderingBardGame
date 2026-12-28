import { describe, expect, it } from 'vitest';
import { ShaderChunk } from 'three';
import three from '../../node_modules/three/build/three.module.js?raw';
import { pruneShaders, shaderPiecesAsked } from './pruneShaders';

const sources = import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
const asked = Object.entries(sources).flatMap(([file, source]) => shaderPiecesAsked(source, file));
const emptied = (code: string) => (code.match(/^(?:const|var) [\w$]+ = "";$/gm) ?? []).length;

describe('the shaders three carries for other games (run 534)', () => {
  const pruned = pruneShaders(three, asked);

  it('are left out, and enough of them to be worth it', () => {
    expect(emptied(pruned)).toBeGreaterThan(40);
    expect(three.length - pruned.length).toBeGreaterThan(50_000);
    expect(pruned).not.toContain('#define STANDARD');
  });

  it('and nothing the game or a kept material includes is', () => {
    // Whatever is still in the file must find every piece it includes.
    const chunks = ShaderChunk as unknown as Record<string, string>;
    const wanted = new Set([...asked, ...[...pruned.matchAll(/#include <(\w+)>/g)].map((m) => m[1])]);
    expect(wanted.size).toBeGreaterThan(20);
    for (const name of wanted) {
      expect(chunks[name], name).toBeTruthy();
      expect(pruned.includes(JSON.stringify(chunks[name])), name).toBe(true);
    }
  });

  it('changes no line of code, only strings', () => {
    const bare = (code: string) => code.replace(/^((?:const|var) [\w$]+ = )"(?:[^"\\]|\\.)*";$/gm, '$1"";');
    expect(bare(pruned)).toBe(bare(three));
  });

  it('stops the build rather than ship a surface that draws nothing', () => {
    expect(() => shaderPiecesAsked('const m = new MeshStandardMaterial({});', 'a.ts')).toThrow(/MeshStandardMaterial/);
    expect(() => pruneShaders(three, ['no_such_piece'])).toThrow(/no_such_piece/);
    expect(() => pruneShaders('export {};', [])).toThrow(/changed shape/);
  });
});
