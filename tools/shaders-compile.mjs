// shaders-compile: every shader the game ships compiles (M211, run 624).
// The pull request's check runs this (ci.yml). Tests and the build stay green when a
// shader is broken, because to both of them it is a string, and a phone would then draw
// that thing black or not at all.
//
// Boots an upright phone at each picture quality and goes where new shaders turn up: the
// road by day and night, a busk, the fire, the festival. Every program is checked as it is
// linked, drawn with or not. It fails if
//  - one does not link, or three.js or the page reports an error,
//  - a picture comes out as one flat colour,
//  - a shader written in src/ was never met. Then add the place it is used to PLACES.
//
// Usage: npm run build && npx vite preview &  node tools/shaders-compile.mjs   (30 s; ONLY=low)
import { readFileSync, readdirSync } from 'node:fs';
import { BASE_URL, launch } from './browser.mjs';

const TIERS = ['high', 'medium', 'low'].filter((t) => !process.env.ONLY || t === process.env.ONLY);
const NOW = Date.parse('2027-01-08T16:00:00Z');
const allProblems = new Set();
const met = new Set();
const began = Date.now();
const say = (text) => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(3)} s  ${text}`);

/** Twelve fires behind him: the next one is the festival. */
const beforeFestival = {
  'wb.journey.v1': { v: 1, day: '2027-01-07', t: NOW - 86_400_000, phase: 'resting', s: 600, f: 0.9, coins: 50, delight: 5, instrument: 'lute', unlocked: ['lute'], visited: [], tunes: ['mary'], metres: 7560, earned: 1080, encounters: 18, campfires: 12, journal: [], met: [] },
};

/** Where new shaders turn up, by the save that is open. Metres from the start, or back from the fire.
 *  A pose that leaves a busk says 'walking', or the whole tune is waited for. */
const PLACES = {
  new: [
    { name: 'the road', at: { s: 60, dayFraction: 0.4, phase: 'walking' } },
    { name: 'a busk', at: { phase: 'busking' } },
    { name: 'the fire', fromEnd: 3, at: { dayFraction: 0.9, phase: 'walking' }, rests: true },
  ],
  festival: [{ name: 'the festival', fromEnd: 3, at: { dayFraction: 0.9, phase: 'walking' }, rests: true }],
};

/** Runs in the page before the game: keeps every shader's text, and asks after every link. */
function listen() {
  const gl = WebGL2RenderingContext.prototype;
  const seen = (window.__shaders = { sources: new Set(), broken: [], linked: 0, lost: 0 });
  // The event never bubbles, but it is caught on its way down.
  window.addEventListener('webglcontextlost', () => { seen.lost += 1; }, true);
  const { shaderSource, linkProgram } = gl;
  gl.shaderSource = function (shader, source) {
    seen.sources.add(source);
    return shaderSource.call(this, shader, source);
  };
  gl.linkProgram = function (program) {
    linkProgram.call(this, program);
    seen.linked += 1;
    if (this.getProgramParameter(program, this.LINK_STATUS) || this.isContextLost()) return;
    const logs = this.getAttachedShaders(program).map((s) => this.getShaderInfoLog(s)).filter(Boolean);
    seen.broken.push((logs.join('\n') || this.getProgramInfoLog(program) || 'no reason given').trim());
  };
}

/** How far the picture is from one flat colour (the spread of its brightness, 0 to 127). */
function spread() {
  const { app, stage } = window.bard;
  app.renderFrame(stage.scene, stage.camera);
  const gl = app.renderer.getContext();
  const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let [n, sum, squares] = [0, 0, 0];
  for (let i = 0; i < px.length; i += 16) {
    const v = (px[i] + px[i + 1] + px[i + 2]) / 3;
    n += 1;
    sum += v;
    squares += v * v;
  }
  return Math.sqrt(Math.max(0, squares / n - (sum / n) ** 2));
}

const browser = await launch();

/** Chrome's graphics process can die under two pages at once (run 628). Every program then reads as broken, with
 *  nothing in its log, and that says nothing about the shader: such a visit is made again. A shader that kills it
 *  every time still fails. */
const TRIES = 3;

async function visit(tier, save, tries = TRIES) {
  const problems = new Set();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(listen);
  await ctx.addInitScript(
    ([quality, records]) => {
      localStorage.setItem('wb.quality.v1', quality);
      for (const [k, v] of Object.entries(records)) localStorage.setItem(k, JSON.stringify(v));
    },
    [tier, save === 'festival' ? beforeFestival : {}],
  );
  const page = await ctx.newPage();
  let where = 'the opening';
  const wrong = (what) => problems.add(`${tier}, ${where}: ${what}`);
  page.on('pageerror', (e) => wrong(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (/THREE\.WebGLProgram|shader error|GL_INVALID/i.test(m.text())) wrong(m.text().slice(0, 600));
  });
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(BASE_URL);
  await page.waitForFunction(() => window.bard?.stage, null, { timeout: 60_000 });
  // The finishing passes and the world's casters come in over the first half second of play.
  await page.waitForTimeout(2500);
  const drawn = [];
  for (const place of PLACES[save]) {
    where = place.name;
    await page.evaluate(({ at, fromEnd }) => {
      const { stage } = window.bard;
      stage.pose(fromEnd === undefined ? at : { ...at, s: stage.road.lengthM - fromEnd });
    }, place);
    if (place.rests) await page.waitForFunction(() => window.bard.stage.journey.phase === 'resting', null, { timeout: 60_000, polling: 100 });
    await page.waitForTimeout(1500);
    const s = await page.evaluate(spread);
    drawn.push(`${place.name} ${s.toFixed(0)}`);
    if (process.env.LOG) say(drawn.at(-1));
    if (s < 4) wrong(`the picture is one flat colour (spread ${s.toFixed(1)})`);
  }
  const seen = await page.evaluate(() => ({ ...window.__shaders, sources: [...window.__shaders.sources] }));
  for (const log of seen.broken) problems.add(`${tier}: a shader does not compile:\n    ${log.slice(0, 600)}`);
  for (const source of seen.sources) for (const line of source.split('\n')) met.add(line.trim());
  say(`${tier}, ${save}: ${seen.linked} programs; ${drawn.join(', ')}`);
  await ctx.close();
  if (seen.lost && tries > 1) {
    say(`${tier}, ${save}: the browser lost its graphics; again`);
    return visit(tier, save, tries - 1);
  }
  if (seen.lost) problems.add(`${tier}, ${save}: the browser lost its graphics ${TRIES} times running`);
  for (const problem of problems) allProblems.add(problem);
}

/** The lines of every shader in src/ that reach the phone as written. */
function* written() {
  for (const file of readdirSync('src', { recursive: true })) {
    if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue;
    const text = readFileSync(`src/${file}`, 'utf8');
    for (const m of text.matchAll(/\/\* glsl \*\/ `([^`]*void main[^`]*)`/g)) {
      const lines = m[1]
        .replace(/\/\*[^]*?\*\/|\/\/.*/g, ' ')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#') && !l.includes('${'));
      yield { at: `src/${file}:${text.slice(0, m.index).split('\n').length}`, lines };
    }
  }
}

// Two at a time: more would starve each other of the software renderer.
const visits = [...TIERS.map((tier) => [tier, 'new']), [TIERS[0], 'festival']];
const worker = async () => {
  for (let next; (next = visits.shift()); ) await visit(...next);
};
await Promise.all([worker(), worker()]);
await browser.close();

let count = 0;
if (!process.env.ONLY) {
  for (const { at, lines } of written()) {
    count += 1;
    const missing = lines.filter((l) => !met.has(l));
    if (missing.length) allProblems.add(`${at}: never compiled here (no "${missing[0]}"). Add the place it is used to PLACES`);
  }
  // A pattern that stops matching must not read as "all met".
  if (count < 20) allProblems.add(`only ${count} shaders found in src/: has the glsl mark changed?`);
}
console.log(allProblems.size ? `FAIL (${allProblems.size}):\n  ${[...allProblems].join('\n  ')}` : `PASS: ${count} shaders written, all compiled`);
process.exit(allProblems.size ? 1 : 0);
