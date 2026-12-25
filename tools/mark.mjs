// The mark: the bard's red hat, with a note in the band where a feather goes.
//
// One drawing for every place it is worn: the web icons and both phones' icons
// and opening screens (tools/make-icons.mjs), and the feature graphic
// (tools/store-shots.mjs).
//
// Drawn in an Android adaptive icon's 108-unit square. Launchers show the
// middle 72 and may cut that to a circle, so everything stays within 33 of the
// centre. Facets, not gradients, because the game is made of facets.
// A piece reaches a little under the one drawn over it, or a hairline shows.
// `d` uses M, L, C and Z with absolute points only: that is what
// make-icons.mjs reads. `mono` is how strongly a piece shows on phones that
// draw every icon in one colour.
export const BOX = 108;
/** The part an ordinary square icon shows: [offset, size]. */
export const SHOWN = [18, 72];

/** Dusk, as the first road has it, from the top down. */
export const SKY = [
  [0, '#2b2142'],
  [0.45, '#5a3556'],
  [0.8, '#a4584f'],
  [1, '#c9784f'],
];

export const HAT = [
  // the crown: lit side, front, shaded side
  { fill: '#e2553a', mono: 0.55, d: 'M35.2 61.5 L39.4 41.8 L47.4 37.1 L50.2 38.5 L50.2 62.5 Z' },
  { fill: '#c23a34', mono: 0.45, d: 'M47.4 37.1 L57.8 39.4 L62.9 44.6 L65.3 59.6 L46.5 62.5 Z' },
  { fill: '#8f2736', mono: 0.55, d: 'M57.8 39.4 L62.9 44.6 L70.9 60.1 L60.6 62 Z' },
  // the band
  { fill: '#f0b25c', mono: 0.2, d: 'M34.8 56.8 C44.6 62 59.6 61.5 69.6 55.4 L71.3 60.6 C59.6 67.2 44.6 67.6 33.7 62.5 Z' },
  // the brim, its underside, and the light along its edge
  { fill: '#7a2133', mono: 0.35, d: 'M25.3 62.9 L42.7 66.2 L69 65.3 L83.1 60.1 C76.6 80.3 34.3 82.7 25.3 62.9 Z' },
  { fill: '#d2453a', mono: 0.55, d: 'M25.3 62.9 C26.7 59.2 30.5 58.7 33.9 59.6 C44.6 66.2 59.6 65.8 71.1 58.3 C74.7 56.4 80.8 56.4 83.1 60.1 C71.9 76.6 34.3 76.1 25.3 62.9 Z' },
  // the note: its head tucked in the band, its flag the feather's plume
  { fill: '#fbeed3', mono: 1, d: 'M61.5 54.5 L70.4 27.2 L73.7 28.2 L64.9 55.9 Z' },
  { fill: '#fbeed3', mono: 1, d: 'M70.4 27.2 L73.7 28.2 C75.2 34.7 83.1 36.6 79 48.4 C78.6 42.2 74.7 39.9 70.2 39.3 Z' },
  { fill: '#fbeed3', mono: 1, d: 'M64.9 52.6 C66.7 56.8 62.5 61.5 57.3 62.1 C52.6 62.5 50.2 59.3 51.7 55.9 C53.4 52.1 58.7 49.7 62.1 50.6 C63.4 51 64.4 51.6 64.9 52.6 Z' },
];

/** As an SVG picture of part of the square. */
export function markSvg({ box = [...SHOWN], sky = true, round = 0 } = {}) {
  const [at, size] = box;
  const back = sky
    ? `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${SKY.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>` +
      `<rect x="${at}" y="${at}" width="${size}" height="${size}" rx="${round}" fill="url(#s)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${at} ${at} ${size} ${size}">${back}${HAT.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`).join('')}</svg>`;
}

const vector = (paths) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make-icons.mjs from tools/mark.mjs. Change it there. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="${BOX}dp"
    android:height="${BOX}dp"
    android:viewportWidth="${BOX}"
    android:viewportHeight="${BOX}">
${paths.join('\n')}
</vector>
`;

/** The Android drawables, by file name. */
export const ANDROID = {
  'ic_launcher_foreground.xml': vector(HAT.map((p) => `    <path android:fillColor="${p.fill}" android:pathData="${p.d}" />`)),
  'ic_launcher_monochrome.xml': vector(HAT.map((p) => `    <path android:fillColor="#ffffff" android:fillAlpha="${p.mono}" android:pathData="${p.d}" />`)),
  'ic_launcher_background.xml': vector([
    `    <path android:pathData="M0 0 L${BOX} 0 L${BOX} ${BOX} L0 ${BOX} Z">
        <aapt:attr name="android:fillColor">
            <gradient android:type="linear" android:startX="0" android:endX="0" android:startY="${SHOWN[0]}" android:endY="${SHOWN[0] + SHOWN[1]}">
${SKY.map(([o, c]) => `                <item android:offset="${o}" android:color="${c}" />`).join('\n')}
            </gradient>
        </aapt:attr>
    </path>`,
  ]),
};
