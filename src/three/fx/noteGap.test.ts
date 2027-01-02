import { describe, expect, it } from 'vitest';
import { TRAVEL_TIME_MS } from '../../core/beats';
import { INSTRUMENTS } from '../../core/instruments';
import { noteShape, paintNote } from '../../core/noteShape';
import { stemDown, stepInKey } from '../../core/notation';
import { expandSong, songKey } from '../../core/song';
import { BOOK_TWO_SONGS, SONGS } from '../../core/songs';
import { FLAT_BORN_PAST_M, LEDGER_HALF_PX, STEP_PX, flatEnvelope, flatStaff, ledgerOffsets } from './SongNotes';

/**
 * Quick notes stand apart (run 651). A note's place is its timing, so what may give
 * is how it is drawn: its tail, its ledger line and its swell.
 */
const BASE_BPM = 92;
const STEP_M = 0.082;
const SPACE_PX = STEP_PX * 2;
type P = [number, number];
/** The edges of what `paintNote` really draws, as points in staff spaces. */
function outline(step: number, beats: number): P[] {
  const pts: P[] = [];
  let at: P = [0, 0];
  const line = (a: P, b: P) => {
    for (let i = 0; i <= 30; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / 30, a[1] + ((b[1] - a[1]) * i) / 30]);
  };
  const oval = (x: number, y: number, rx: number, ry: number, lean: number) => {
    for (let i = 0; i < 90; i++) {
      const t = (i / 90) * Math.PI * 2;
      const [u, v] = [rx * Math.cos(t), ry * Math.sin(t)];
      pts.push([x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)]);
    }
  };
  const rect = (x: number, y: number, w: number, h: number) => {
    line([x, y], [x, y + h]);
    line([x + w, y], [x + w, y + h]);
    line([x, y], [x + w, y]);
    line([x, y + h], [x + w, y + h]);
  };
  const ctx = {
    save() {}, restore() {}, scale() {}, beginPath() {}, closePath() {}, fill() {},
    fillRect: rect,
    moveTo: (x: number, y: number) => { at = [x, y]; },
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => {
      const [x, y] = at;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const s = 1 - t;
        const along = (p: number, q: number, r: number, z: number) =>
          s * s * s * p + 3 * s * s * t * q + 3 * s * t * t * r + t * t * t * z;
        pts.push([along(x, a, c, e), along(y, b, d, f)]);
      }
      at = [e, f];
    },
    arc: (x: number, y: number, r: number) => oval(x, y, r, r, 0),
    ellipse: oval,
  };
  paintNote(ctx as unknown as CanvasRenderingContext2D, noteShape(beats), { space: 1, down: stemDown(step), onLine: step % 2 === 0 });
  for (const o of ledgerOffsets(step)) rect(-LEDGER_HALF_PX / SPACE_PX, -o / 2 - 2.75 / SPACE_PX, (2 * LEDGER_HALF_PX) / SPACE_PX, 5.5 / SPACE_PX);
  return pts;
}

/** The least paper between two notes that follow each other, the first on the barline, in pixels on a screen `width` wide. */
function closestPx(tempoFeel: number, width: number, height: number): { px: number; where: string } {
  let closest = { px: Infinity, where: '' };
  for (const song of [...SONGS, ...BOOK_TWO_SONGS]) {
    const key = songKey(song);
    const beats = expandSong(song, BASE_BPM * tempoFeel);
    const staff = flatStaff(width / height, 50, Math.abs(key?.fifths ?? 0))!;
    const pxPerM = width / (staff.arcM - FLAT_BORN_PAST_M + staff.tailM);
    const seen = new Set<string>();
    beats.slice(1).forEach((b, i) => {
      const a = beats[i];
      const pair = `${song.id} ${a.semitone} ${a.beats} ${b.semitone} ${b.beats}`;
      if (a.beats >= 1 || a.rest || b.rest || seen.has(pair)) return;
      seen.add(pair);
      const gap = (b.hitTimeMs - a.hitTimeMs) / TRAVEL_TIME_MS;
      const [from, to] = [stepInKey(a.semitone, key)!, stepInKey(b.semitone, key)!];
      const sizeA = flatEnvelope(1, a.beats < 1).scale * 2 * STEP_M;
      const sizeB = flatEnvelope(1 - gap, b.beats < 1).scale * 2 * STEP_M;
      const next = outline(to, b.beats);
      for (const p of outline(from, a.beats)) {
        for (const q of next) {
          const dx = gap * staff.arcM + q[0] * sizeB - p[0] * sizeA;
          const dy = (to - from) * STEP_M - q[1] * sizeB + p[1] * sizeA;
          const px = Math.hypot(dx, dy) * pxPerM;
          if (px < closest.px) closest = { px, where: pair };
        }
      }
    });
  }
  return closest;
}

describe('quick notes stand apart on a small phone (run 651)', () => {
  it('on the first instrument, in every tune', () => {
    const { px, where } = closestPx(INSTRUMENTS[0].tempoFeel, 360, 740);
    expect(px, where).toBeGreaterThan(7);
  });
  it('and on the quickest', () => {
    const { px, where } = closestPx(Math.max(...INSTRUMENTS.map((i) => i.tempoFeel)), 360, 740);
    expect(px, where).toBeGreaterThan(3);
  });
});
