// What the mix sounds like out of a phone (ROADMAP M14). Renders the game's own
// voices, backing, outdoors and output stage offline, faster than real time,
// then measures them flat and through a small speaker: 12 dB an octave lost
// below 1 kHz, the usual resonance of a phone's micro speaker.
//
// Usage: node tools/phone-mix.mjs      (starts its own dev server; no build needed)
// ONLY=lute one instrument. WAV=1 writes mix-<instrument>.wav and mix-<instrument>-phone.wav.
// Exits 1 if a target below is missed.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { launch } from './browser.mjs';

const PORT = 5187;
const base = `http://localhost:${PORT}/WanderingBardGame/`;
const server = spawn('node_modules/.bin/vite', ['--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const browser = await launch();
const failures = [];
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };
const f = (n) => n.toFixed(1).padStart(6);

function wav(samples, rate) {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + samples.length * 2, 4); out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
  out.write('data', 36); out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  return out;
}

try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ }
    if (i > 100) throw new Error('the dev server never came up');
    await new Promise((r) => setTimeout(r, 200));
  }
  // One page per worker, each its own process: rendering is offline, so sharing the machine changes no number.
  const open = async () => {
  const page = await (await browser.newContext()).newPage();
  await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(`${base}blank.html`);
  await page.addScriptTag({ type: 'module', content: `
    const at = (m) => import('${base}src/' + m + '.ts');
    const [voice, mix, adaptive, output, ambience, manifest, inst, songs, crowd, meeting, planks, bridge] = await Promise.all(
      ['audio/instrumentVoice','audio/mix','audio/adaptive','audio/output','audio/ambience','audio/manifest','core/instruments','core/songs','audio/crowdPart','audio/meetingPart','audio/plankSteps','three/world/bridge'].map(at));
    const RATE = 48000;
    const root = manifest.AUDIO_MANIFEST.rootFrequencyHz;
    const hz = (s) => root * 2 ** (s / 12);
    const biquad = (x, b, a) => {
      const y = new Float32Array(x.length); let x1=0,x2=0,y1=0,y2=0;
      for (let i=0;i<x.length;i++){const v=b[0]*x[i]+b[1]*x1+b[2]*x2-a[0]*y1-a[1]*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v;}
      return y;
    };
    // ITU-R BS.1770 weighting at 48 kHz.
    const weigh = (x) => biquad(biquad(x,[1.53512485958697,-2.69169618940638,1.19839281085285],[-1.69065929318241,0.73248077421585]),[1,-2,1],[-1.99004745483398,0.99007225036621]);
    const phone = (x) => { // 2nd-order Butterworth highpass, 1 kHz
      const w=2*Math.PI*1000/RATE,c=Math.cos(w),al=Math.sin(w)/Math.SQRT2,a0=1+al;
      return biquad(x,[(1+c)/2/a0,-(1+c)/a0,(1+c)/2/a0],[-2*c/a0,(1-al)/a0]);
    };
    const lufs = (p) => p > 0 ? -0.691 + 10*Math.log10(p) : -99;
    const powers = (x, sec, hop) => { const n=sec*RATE|0,h=hop*RATE|0,out=[]; for(let i=0;i+n<=x.length;i+=h){let p=0;for(let j=i;j<i+n;j++)p+=x[j]*x[j];out.push(p/n);} return out; };
    const mean = (a) => a.reduce((s,v)=>s+v,0)/a.length;
    // Integrated loudness, gated as the standard says. Mono content plays from both channels: +3.
    const loud = (x) => { let p=powers(weigh(x),0.4,0.1).filter((v)=>lufs(v)>-70); if(!p.length) return -99;
      const g=lufs(mean(p))-10; p=p.filter((v)=>lufs(v)>g); return lufs(mean(p))+3.01; };
    const peak = (x) => 20*Math.log10(x.reduce((m,v)=>Math.max(m,Math.abs(v)),1e-9));
    // How loud one note sounds: its loudest 125 ms.
    const strike = (x) => lufs(Math.max(...powers(weigh(x),0.125,0.02)))+3.01;

    const scene = (id, mode, drive) => ({ mode, drive, instrument: inst.instrumentById(id), dayFraction: 0.55, biomeId: 'village', weather: 'breezy' });
    async function render({ id, mode, drive, parts, tune = songs.MARY_HAD_A_LITTLE_LAMB, note = null }) {
      const input = scene(id, mode, drive);
      const beatSec = 60 / (92 * input.instrument.tempoFeel);
      const beats = tune.notes.reduce((s,n)=>s+n.beats,0);
      const lengthSec = note === null ? Math.min(11, beats*beatSec) : 0.7;
      const ctx = new OfflineAudioContext(1, lengthSec*RATE, RATE);
      const { volume, outdoors } = output.makeOutput(ctx);
      if (parts.raw) { volume.disconnect(); volume.connect(ctx.destination); }
      const bus = ctx.createGain(); bus.gain.value = mix.musicBusGain(); bus.connect(volume);
      if (parts.melody) {
        let t = 0;
        for (const n of note === null ? tune.notes : [{ semitone: note, beats: 1 }]) {
          if (t >= lengthSec) break;
          if (!n.rest) voice.playVoiceNote(ctx, bus, input.instrument.voice, hz(n.semitone), t+0.005, { holdSec: n.beats*beatSec, gain: mix.melodyGain(mode, drive) });
          t += n.beats*beatSec;
        }
      }
      if (parts.backing) {
        const { layers } = adaptive.updateAdaptive(adaptive.initialAdaptiveState(0), { mode, meter: drive, warmth: drive, biomeId: 'village', key: tune.key, instrument: input.instrument, dayFraction: 0.55, nowSec: 0, barSec: 4*beatSec, barAnchorSec: 0 });
        for (const l of layers) { const v = output.makeBackingVoice(ctx, bus, l.id); v.gain.gain.value = l.targetGain; for (const o of v.oscillators) o.frequency.value = hz(l.semitoneOffset); }
      }
      // Everybody who can come to a busk, from the first bar (run 471).
      if (parts.crowd) {
        const only = (part) => parts.crowd === true || parts.crowd === part;
        for (const beat of crowd.crowdBeats(tune, 60 / beatSec, 1)) for (const part of ['foot', 'hands']) {
          const at = beat.atMs / 1000 - beatSec + 0.005;
          if (at < lengthSec && only(part) && crowd.soundsOn(part, beat)) crowd.playCrowdBeat(ctx, bus, part, at);
        }
        let t = 0;
        for (const n of tune.notes) {
          const at = t; t += n.beats*beatSec;
          if (n.rest || at >= lengthSec) continue;
          const sing = () => { for (const part of ['low voice', 'voice']) if (only(part)) crowd.hum(ctx, bus, part, hz(n.semitone), n.beats*beatSec); };
          if (at === 0) sing(); else ctx.suspend(at).then(() => { sing(); return ctx.resume(); });
        }
      }
      if (parts.bird) ambience.playBirdCall(ctx, bus, parts.bird, 0.1);
      if (parts.plank !== undefined) planks.playPlankStep(ctx, bus, parts.plank, 0.1);
      if (parts.coin) meeting.playCoin(ctx, bus);
      if (parts.met) meeting.playMeetingVoice(ctx, bus, parts.met, hz(note), 0.6, parts.alone);
      if (parts.outdoors) {
        const amb = new ambience.Ambience(ctx, outdoors, { seed: 5, masterGain: mix.ambienceBusGain(input), fadeSec: 0.1 });
        const tick = () => { amb.setScene(parts.land ? { biomeId: parts.land, dayFraction: parts.hour, weather: 'breezy', water: bridge.riverHeard(1, 100) } : parts.river === undefined ? { biomeId: 'village', dayFraction: 0.55, weather: 'breezy' } : { biomeId: 'riverside', dayFraction: 0.55, weather: 'clear', water: bridge.riverHeard(1, parts.river) }); amb.update(ctx.currentTime); };
        tick();
        for (let t = 0.5; t < lengthSec; t += 0.5) ctx.suspend(t).then(() => { tick(); return ctx.resume(); });
      }
      return (await ctx.startRendering()).getChannelData(0);
    }
    window.measure = async (id) => {
      // The same noise every time, or a drum's numbers move by half a dB from run to run.
      let seed = 7;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const out = { modes: {}, notes: [], crowd: [] };
      for (const [mode, drive] of [['walking',1],['busking',1]]) {
        const row = {};
        for (const part of ['melody','backing','outdoors']) {
          const x = await render({ id, mode, drive, parts: { [part]: true, raw: true } });
          row[part] = [loud(x), loud(phone(x))];
        }
        const busk = mode === 'busking';
        if (busk) for (const part of [true, 'foot', 'hands', 'low voice', 'voice']) {
          const x = await render({ id, mode, drive, parts: { crowd: part, raw: true } });
          // One person is judged by the beat: a clap is short, and loudness over time hardly sees it.
          const size = part === true ? loud : strike;
          out.crowd.push([part === true ? 'everybody' : part, size(x), size(phone(x))]);
        }
        if (busk) {
          const x = await render({ id, mode, drive, parts: { melody: true, raw: true } });
          out.tuneStrike = [strike(x), strike(phone(x))];
        }
        const x = await render({ id, mode, drive, parts: { melody: true, backing: true, outdoors: true, crowd: busk } });
        row.all = [loud(x), loud(phone(x))]; row.peak = peak(x);
        const dry = await render({ id, mode, drive, parts: { melody: true, backing: true, outdoors: true, crowd: busk, raw: true } });
        row.dry = peak(dry);
        if (mode === 'walking') window.last = [x, phone(x)];
        out.modes[mode] = row;
      }
      for (const s of [0,2,4,5,7,9,11,12,14,16,17,19]) {
        const x = await render({ id, mode: 'walking', drive: 1, note: s, parts: { melody: true, raw: true } });
        out.notes.push([s, strike(x), strike(phone(x))]);
      }
      // Whoever is met, with each note and giving one back (run 504).
      out.met = [];
      for (const [met, alone] of id !== 'lute' ? [] : [['hum'],['low hum'],['pans'],['fiddle'],['whistle'],['knock'],['clap'],['hoot',true],['hum',true],['bird',true]]) {
        const sizes = [];
        for (const s of [0, 7, 14]) sizes.push(strike(phone(await render({ id, mode: 'walking', drive: 1, note: s, parts: { met, alone, raw: true } }))));
        out.met.push([met + (alone ? ', given back' : ''), mean(sizes)]);
      }
      if (id === 'lute') out.coin = strike(phone(await render({ id, mode: 'walking', drive: 1, note: 0, parts: { coin: true, raw: true } })));
      if (id === 'lute') {
        out.planks = [];
        for (const plank of [0, 1]) { const x = await render({ id, mode: 'walking', drive: 1, note: 0, parts: { plank, raw: true } }); out.planks.push([strike(x), strike(phone(x))]); }
        out.river = [];
        for (const river of [100, 25, 0]) { const x = await render({ id, mode: 'walking', drive: 1, parts: { outdoors: true, river, raw: true } }); out.river.push([loud(x), loud(phone(x))]); }
      }
      // Each land by day and by night, in the wind (the river from beside it).
      out.lands = [];
      if (id === 'lute') for (const land of ['village', 'forest', 'riverside']) for (const hour of [0.32, 0.55, 0]) {
        const x = await render({ id, mode: 'walking', drive: 1, parts: { outdoors: true, land, hour, raw: true } });
        out.lands.push([land + ' ' + { 0.32: 'morning', 0.55: 'noon', 0: 'night' }[hour], loud(x), loud(phone(x))]);
      }
      out.bird = -99;
      for (const bird of [1760, 2093, 3322]) {
        const x = await render({ id, mode: 'walking', drive: 1, note: 0, parts: { bird, raw: true } });
        out.bird = Math.max(out.bird, strike(phone(x)));
      }
      return out;
    };
    window.WAV = ${process.env.WAV === '1'};
    window.ids = inst.INSTRUMENTS.map((i) => i.id);
  ` });
  await page.waitForFunction(() => window.measure, null, { timeout: 60000 });
  return page;
  };
  const first = await open();
  const ids = (await first.evaluate(() => window.ids)).filter((id) => !process.env.ONLY || id === process.env.ONLY);
  const pages = [first, ...await Promise.all(ids.slice(1, 3).map(open))];
  const queue = [...ids];
  const measured = {};
  await Promise.all(pages.map(async (page) => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      measured[id] = await page.evaluate(async (i) => {
        const m = await window.measure(i);
        return { ...m, sound: window.WAV ? window.last.map((x) => Array.from(x)) : null };
      }, id);
    }
  }));
  for (const id of ids) {
    const m = measured[id];
    console.log(`\n${id}   loudness in LUFS, flat / phone`);
    for (const [mode, r] of Object.entries(m.modes)) {
      const pair = (p) => `${f(p[0])} /${f(p[1])}`;
      console.log(`  ${mode}: all ${pair(r.all)}   melody ${pair(r.melody)}   backing ${pair(r.backing)}   outdoors ${pair(r.outdoors)}   peak ${f(r.peak)} dB (${f(r.dry)} before the limiter)`);
    }
    console.log(`  one note, middle C up, flat : ${m.notes.map((n) => f(n[1])).join('')}`);
    console.log(`  one note, middle C up, phone: ${m.notes.map((n) => f(n[2])).join('')}`);
    const { walking, busking } = m.modes;
    console.log(`  crowd at a busk: ${m.crowd.map(([part, a, b]) => `${part} ${f(a)} /${f(b)}`).join('   ')}`);
    for (const [part, flat, small] of m.crowd) {
      const tune = part === 'everybody' ? busking.melody : m.tuneStrike;
      // A drum has no tune to cover: there the voices are the tune, and only have to stay under it.
      const least = part !== 'everybody' ? 7 : id === 'hand-drum' ? 1.5 : 5;
      check(tune[1] - small > least && tune[0] - flat > 1, `${part}: under the played tune, by ${least} dB or more on a phone (${(tune[1] - small).toFixed(1)}, headphones ${(tune[0] - flat).toFixed(1)})`);
      check(tune[1] - small < 19, `${part}: near enough to be heard on a phone`);
    }
    const [flatNotes, phoneNotes] = [1, 2].map((k) => m.notes.map((n) => n[k]));
    // The birds that answer a line (run 448) call over the ringing end of a note.
    if (id === 'lute') {
      const under = phoneNotes.reduce((a, b) => a + b) / phoneNotes.length - m.bird;
      check(under > 4 && under < 12, `on a phone, an answering bird is 4 to 12 dB under a played note (${under.toFixed(1)})`);
    }
    if (id === 'lute') {
      // The bridge (run 556): his steps on the planks, and the river from 100 m, 25 m and over it.
      const mean = (a) => a.reduce((x, y) => x + y) / a.length;
      const [beat, between] = m.planks.map(([flat, small]) => [mean(flatNotes) - flat, mean(phoneNotes) - small]);
      check(Math.min(...beat, ...between) > 4 && Math.max(beat[1], between[1]) < 19, `a step on the bridge is 4 to 19 dB under a played note (on the beat ${beat.map(f)}, between ${between.map(f)}; headphones, phone)`);
      const swell = [0, 1].map((k) => m.river[2][k] - m.river[0][k]);
      check(Math.min(...swell) > 4, `the river swells by 4 dB or more at its bridge (${swell.map(f)}; from ${m.river.map((r) => f(r[1]))} on a phone)`);
      check(walking.melody[0] > m.river[2][0] + 10 && walking.melody[1] > m.river[2][1] + 10, `and stays 10 dB under the tune (${f(walking.melody[0] - m.river[2][0])}, ${f(walking.melody[1] - m.river[2][1])})`);
    }
    if (id === 'lute') {
      // A coin reaching the purse (run 516), when the tune is over.
      const under = phoneNotes.reduce((a, b) => a + b) / phoneNotes.length - m.coin;
      check(under > 4 && under < 14, `on a phone, a coin in the purse is 4 to 14 dB under a played note (${under.toFixed(1)})`);
    }
    for (const [land, flat, small] of m.lands) {
      const under = [walking.melody[0] - flat, walking.melody[1] - small];
      check(Math.min(...under) > 12, `${land}: the outdoors stays 12 dB under the tune (${under.map(f)})`);
    }
    for (const [who, size] of m.met) {
      const under = phoneNotes.reduce((a, b) => a + b) / phoneNotes.length - size;
      const most = who.includes('given back') ? 12 : 19;
      check(under > 2 && under < most, `on a phone, somebody met (${who}) is 2 to ${most} dB under a played note (${under.toFixed(1)})`);
    }
    const spread = (a) => Math.max(...a) - Math.min(...a);
    // The lute is what everyone learns on. A drum or a bell leans on the band for its tune.
    const over = id === 'lute' ? 6 : 3;
    for (const [mode, r] of Object.entries(m.modes)) {
      check(r.melody[0] > r.backing[0] && r.melody[1] > r.backing[1] + over, `${mode}: the played tune is over the band, by ${over} dB or more on a phone`);
      check(r.melody[0] > r.outdoors[0] + 12 && r.melody[1] > r.outdoors[1] + 12, `${mode}: the outdoors stays 12 dB under the tune`);
      check(r.peak < -0.2, `${mode}: nothing clips`);
    }
    check(Math.abs(walking.all[0] + 18) < 5, 'as loud as a phone game should be (-18 LUFS, give or take 5)');
    check(busking.all[0] >= walking.all[0], 'a busk is at least as loud as the walk');
    // A drum has no pitch, so nobody reads a tune off its low notes.
    if (id !== 'hand-drum') {
      // A high flute or bell really is the louder one.
      const most = id === 'lute' ? 8 : 13;
      check(spread(phoneNotes) < most, `on a phone, middle C is within ${most} dB of the top of the staff (${spread(phoneNotes).toFixed(1)})`);
    }
    check(spread(flatNotes) < 5, `on headphones, all notes are within 5 dB (${spread(flatNotes).toFixed(1)})`);
    if (process.env.WAV === '1') {
      const [flat, small] = m.sound;
      writeFileSync(`mix-${id}.wav`, wav(flat, 48000));
      writeFileSync(`mix-${id}-phone.wav`, wav(small, 48000));
    }
  }
} finally {
  await browser.close();
  server.kill();
}
if (failures.length) { console.error(`\n${failures.length} problem(s)`); process.exit(1); }
