import { expect, it } from 'vitest';
import pkg from '../package.json';
import shipped from '../public/licenses.txt?raw';

it('every library in the game ships with its licence (run 577)', () => {
  for (const name of Object.keys(pkg.dependencies)) expect(shipped, name).toContain(`==== ${name} ====`);
  expect(shipped).toMatch(/Copyright.*three\.js authors/i);
});
