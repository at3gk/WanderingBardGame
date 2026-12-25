// Temporary (run 460): which part of the shared shader does the emulator refuse to draw?
export const setup = `(() => {
  const { app, stage } = bard, el = app.renderer.domElement, gl = app.renderer.getContext();
  const c = document.createElement('canvas'); c.width = 195; c.height = 433;
  const g = c.getContext('2d', { willReadFrequently: true });
  const still = () => { app.renderFrame(stage.scene, stage.camera); g.drawImage(el, 0, 0, 195, 433); return g.getImageData(0, 0, 195, 433).data; };
  const inst = []; stage.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.material.userData?.painterly) inst.push(o); });
  const body = []; stage.bard.group.traverse((o) => { if (o.isMesh && o.visible && o.material.userData?.painterly) body.push(o); });
  const sets = { body, inst };
  let base = {};
  const measure = (set) => { const parts = sets[set]; const was = still(); parts.forEach((o) => (o.visible = false)); const now = still(); parts.forEach((o) => (o.visible = true));
    let n = 0; for (let i = 0; i < was.length; i += 4) if (Math.abs(was[i] - now[i]) + Math.abs(was[i + 1] - now[i + 1]) + Math.abs(was[i + 2] - now[i + 2]) > 24) n++; return n; };
  const end = (s, add) => { const i = s.lastIndexOf('}'); return s.slice(0, i) + add + '}' + s.slice(i + 1); };
  const start = (s, add) => s.replace('void main() {', 'void main() {' + add);
  const RED = 'gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);';
  const PLAIN = '\\nmat4 mm = modelMatrix;\\n#ifdef USE_INSTANCING\\nmm = mm * instanceMatrix;\\n#endif\\ngl_Position = projectionMatrix * viewMatrix * mm * vec4(position, 1.0);\\n';
  const noTable = (v) => v.replace(/vMatter = MATTER\\[[^;]*;/, 'vMatter = vec4(0.9, 0.0, 0.04, 0.5);').replace(/vMatterMap = MATTER_MAP\\[[^;]*;/, 'vMatterMap = vec2(0.0, 1.0);').replace(/const vec4 MATTER\\[[^;]*;/, '').replace(/const vec2 MATTER_MAP\\[[^;]*;/, '');
  const noMatter = (v) => v.replace('attribute float aMatter;', 'const float aMatter = 0.0;');
  const noSway = (v) => v.replace(/attribute float aSway;/g, 'const float aSway = 0.0;');
  const V = {
    asShipped: (m) => {}, 
    redAtEnd: (m) => { m.fragmentShader = end(m.fragmentShader, RED); },
    redAtStart: (m) => { m.fragmentShader = start(m.fragmentShader, RED + 'return;'); },
    plainPosition: (m) => { m.vertexShader = end(m.vertexShader, PLAIN); m.fragmentShader = end(m.fragmentShader, RED); },
    onlyPosition: (m) => { m.vertexShader = 'void main() {' + PLAIN + '}'; m.fragmentShader = 'void main() {' + RED + '}'; },
    noTable: (m) => { m.vertexShader = noTable(m.vertexShader); },
    noMatter: (m) => { m.vertexShader = noMatter(m.vertexShader); },
    noSway: (m) => { m.vertexShader = noSway(m.vertexShader); },
    noTableNoMatterNoSway: (m) => { m.vertexShader = noSway(noMatter(noTable(m.vertexShader))); },
    noColor: (m) => { m.vertexShader = m.vertexShader.replace('attribute vec3 color;', 'const vec3 color = vec3(1.0);'); },
    readsNothingMissing: (m) => { m.vertexShader = noSway(noMatter(m.vertexShader)).replace('attribute vec3 color;', 'const vec3 color = vec3(1.0);'); },
    noShadowInputs: (m) => { m.vertexShader = m.vertexShader.replace('#include <shadowmap_vertex>', ''); },
    noDepthTest: (m) => { m.depthTest = false; },
    plainFragment: (m) => { m.fragmentShader = 'void main() {' + RED + '}'; },
    suppliesAll: (m, parts) => { for (const o of parts) { const g = o.geometry, Attr = g.attributes.position.constructor, k = g.attributes.position.count;
      for (const [name, size] of [['color', 3], ['aSway', 1], ['aMatter', 1]]) if (!g.attributes[name]) g.setAttribute(name, new Attr(new Float32Array(k * size), size)); } },
  };
  window.__diag = { names: Object.keys(V), run(set, name) {
    const parts = sets[set], old = parts.map((o) => o.material), made = new Map();
    parts.forEach((o) => { let m = made.get(o.material); if (!m) { m = o.material.clone(); V[name](m, parts); m.needsUpdate = true; made.set(o.material, m); } o.material = m; });
    while (gl.getError()) {}
    let n, err; try { n = measure(set); err = gl.getError(); } finally { parts.forEach((o, i) => (o.material = old[i])); }
    const bad = app.renderer.info.programs.filter((p) => p.diagnostics && !p.diagnostics.runnable).map((p) => p.diagnostics.programLog + p.diagnostics.vertexShader.log + p.diagnostics.fragmentShader.log);
    [...made.values()].forEach((m) => m.dispose());
    return { n, err, bad: bad.join('|').slice(0, 600) }; } };
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  const kinds = (o) => o && Object.fromEntries([...Object.entries(o.geometry.attributes), ['instanceMatrix', o.instanceMatrix], ['instanceColor', o.instanceColor]].filter(([, a]) => a).map(([k, a]) => [k, a.array.constructor.name + a.itemSize + (a.normalized ? 'n' : '')]));
  return { gpu: x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL), version: gl.getParameter(gl.VERSION), varyings: gl.getParameter(gl.MAX_VARYING_VECTORS), attribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS), vu: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS), fu: gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS), tex: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
    body: body.length, inst: inst.length, bodyKinds: kinds(body[0]), instKinds: kinds(inst[0]), names: window.__diag.names }; })()`;
export async function diagnose(run) {
  const about = await run(setup);
  console.log('DIAG', JSON.stringify(about));
  for (const set of ['body', 'inst']) for (const name of about.names) {
    try { console.log('DIAG', set, name, JSON.stringify(await run(`window.__diag.run('${set}', '${name}')`))); }
    catch (error) { console.log('DIAG', set, name, 'threw', error.message); }
  }
}
