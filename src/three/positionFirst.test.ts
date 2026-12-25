import { expect, it } from 'vitest';
import { positionFirst } from './App';

it('puts the position in slot 0 before every link (an Android driver draws nothing otherwise)', () => {
  const calls: unknown[][] = [];
  const gl = {
    bindAttribLocation: (...a: unknown[]) => void calls.push(['bind', ...a]),
    linkProgram: (...a: unknown[]) => void calls.push(['link', ...a]),
  };
  positionFirst(gl);
  const program = {} as WebGLProgram;
  gl.linkProgram(program);
  expect(calls).toEqual([['bind', program, 0, 'position'], ['link', program]]);
});
