// Every icon the game wears, made from docs/store/art/icon.svg. The results are
// committed, so a build needs no browser: run this only when the drawing changes.
//
//   node tools/make-icons.mjs     (needs PLAYWRIGHT_PATH, like the browser checks)
//
// - public/icons: the web demo's. Edge to edge and opaque: iOS shows a clear
//   corner as black, and the manifest calls them maskable. They are also what lets
//   Safari install the page, which is what keeps a walk from being deleted.
// - docs/store: Play's 512 px icon.
// - ios: the app's 1024 px icon, and the mark alone for the launch screen.
// - android: both layers as vector drawables. The splash shows the front one.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(ROOT, 'docs/store/art/icon.svg'), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');
const group = (id) => svg.match(new RegExp(`<g id="${id}"[\\s\\S]*?</g>`))[0];
const markOnly = svg.replace(group('sky'), '');

const ASSETS = 'ios/App/App/Assets.xcassets';
const PICTURES = [
  ['public/icons/icon-192.png', svg, 192],
  ['public/icons/icon-512.png', svg, 512],
  ['public/icons/apple-touch-icon.png', svg, 180],
  ['docs/store/pictures/icon-512.png', svg, 512],
  [`${ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png`, svg, 1024],
  [`${ASSETS}/LaunchMark.imageset/mark@2x.png`, markOnly, 384],
  [`${ASSETS}/LaunchMark.imageset/mark@3x.png`, markOnly, 576],
];

const browser = await launch();
for (const [file, drawing, px] of PICTURES) {
  const page = await browser.newPage({ viewport: { width: px, height: px } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${drawing}`);
  const png = await page.screenshot({ omitBackground: drawing === markOnly });
  // Colour type 2 has no alpha channel. The App Store refuses an icon that has one.
  if (drawing === svg && png[25] !== 2) throw new Error(`${file} has an alpha channel`);
  mkdirSync(dirname(join(ROOT, file)), { recursive: true });
  writeFileSync(join(ROOT, file), png);
  console.log(`${file}  ${px}x${px}  ${png.length} bytes`);
  await page.close();
}
await browser.close();

/** One group of the drawing as an Android vector drawable. */
function vector(id) {
  const g = group(id);
  const move = g.match(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/);
  const stops = [...svg.matchAll(/<stop offset="([\d.]+)" stop-color="(#\w+)"/g)]
    .map(([, at, colour]) => `                <item android:offset="${at}" android:color="${colour}" />`)
    .join('\n');
  const paths = [...g.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)].map(([, fill, d]) =>
    fill.startsWith('#')
      ? `        <path android:fillColor="${fill}" android:pathData="${d}" />`
      : `        <path android:pathData="${d}">
            <aapt:attr name="android:fillColor">
            <gradient android:type="linear" android:startX="0" android:startY="0" android:endX="0" android:endY="108">
${stops}
            </gradient>
            </aapt:attr>
        </path>`,
  );
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- Made by tools/make-icons.mjs from docs/store/art/icon.svg. Change that. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group${move ? ` android:translateX="${move[1]}" android:translateY="${move[2]}" android:scaleX="${move[3]}" android:scaleY="${move[3]}"` : ''}>
${paths.join('\n')}
    </group>
</vector>
`;
}
const DRAWABLES = 'android/app/src/main/res/drawable';
writeFileSync(join(ROOT, DRAWABLES, 'ic_launcher_foreground.xml'), vector('mark'));
writeFileSync(join(ROOT, DRAWABLES, 'ic_launcher_background.xml'), vector('sky'));
console.log(`${DRAWABLES}/ic_launcher_{foreground,background}.xml`);
