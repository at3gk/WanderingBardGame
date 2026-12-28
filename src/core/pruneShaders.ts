/**
 * Leaves out of the build the shaders three.js carries for materials this game
 * doesn't use (run 534). They are strings in one object, so the bundler can't
 * tell: about 15 kB of a new player's 320 kB download was physical, Phong and
 * toon lighting that nothing here draws with.
 *
 * Used by vite.config.ts; nothing in the game imports it. `vite dev` and the
 * tests run three as it ships. The build stops, and says why, if the game
 * starts to use something left out or if three's file no longer reads this way.
 */

/** Material class, and the names three gives its two shaders. */
const UNUSED: Readonly<Record<string, string>> = {
  MeshLambertMaterial: 'meshlambert',
  MeshPhongMaterial: 'meshphong',
  MeshStandardMaterial: 'meshphysical',
  MeshPhysicalMaterial: 'meshphysical',
  MeshToonMaterial: 'meshtoon',
  MeshMatcapMaterial: 'meshmatcap',
  MeshNormalMaterial: 'meshnormal',
  PointsMaterial: 'points',
  LineDashedMaterial: 'linedashed',
  SpriteMaterial: 'sprite',
  ShadowMaterial: 'shadow',
};

/** Asked for by name in three's own code, not by an `#include`. */
const ALWAYS = ['tonemapping_pars_fragment', 'colorspace_pars_fragment'];

const included = (glsl: string): string[] =>
  [...glsl.matchAll(/#include +<([\w.]+)>/g)].map((m) => m[1]);

/** Every shader piece the game's own source asks three for, and a stop if it uses a material left out. */
export function shaderPiecesAsked(source: string, file: string): string[] {
  for (const name of Object.keys(UNUSED)) {
    if (new RegExp(`\\bnew ${name}\\b`).test(source)) {
      throw new Error(`${file} uses ${name}, whose shader the build leaves out: take it off UNUSED in pruneShaders.ts`);
    }
  }
  return included(source);
}

/** three.module.js with every piece emptied that neither `asked` nor a kept material reaches. */
export function pruneShaders(three: string, asked: Iterable<string>): string {
  const start = three.indexOf('const ShaderChunk = {');
  const table = three.slice(start, three.indexOf('};', start));
  const nameOf = new Map([...table.matchAll(/^\s*(\w+): ([\w$]+),?$/gm)].map((m) => [m[1], m[2]]));
  const text = new Map(
    [...three.matchAll(/^(?:const|var) ([\w$]+) = ("(?:[^"\\]|\\.)*");$/gm)].map((m) => [m[1], m[2]]),
  );
  if (start < 0 || nameOf.size < 100 || [...nameOf.values()].some((v) => !text.has(v))) {
    throw new Error("pruneShaders: three's shader table has changed shape");
  }

  const dropped = new Set(Object.values(UNUSED).flatMap((n) => [`${n}_vert`, `${n}_frag`]));
  const kept = new Set<string>();
  const queue = [...asked, ...ALWAYS, ...[...nameOf.keys()].filter((n) => /_(vert|frag)$/.test(n) && !dropped.has(n))];
  for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
    if (kept.has(name)) continue;
    const variable = nameOf.get(name);
    if (variable === undefined) throw new Error(`pruneShaders: three has no shader piece called ${name}`);
    kept.add(name);
    queue.push(...included(text.get(variable)!));
  }

  const empty = new Set([...nameOf].filter(([name]) => !kept.has(name)).map(([, variable]) => variable));
  return three.replace(/^((?:const|var) ([\w$]+) = )"(?:[^"\\]|\\.)*";$/gm, (line, head: string, variable: string) =>
    empty.has(variable) ? `${head}"";` : line,
  );
}
