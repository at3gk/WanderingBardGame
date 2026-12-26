// Every screen with words on it, on a phone whose font size is turned up (M17,
// run 443): does anything spill out of its button, off the screen or onto its
// neighbour?
//
// TEXT=1.5 (default here), VIEWPORTS=320x568,360x740,844x390, ONLY=<screen>, SHOTS=dir.
// About 25 s a size. Needs `vite preview` on 4173. Exits 1 on failure.
process.env.TEXT ??= '1.5';
const { launch, BASE_URL } = await import('./browser.mjs');

const SIZES = (process.env.VIEWPORTS ?? '320x568,360x740,844x390').split(',').map((v) => v.split('x').map(Number));
const SHOTS = process.env.SHOTS;
let failed = 0;

/** What a player would see wrong, in the page. */
const faults = () => {
  const bad = [];
  const words = [];
  const under = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent.trim()) continue;
    let seen = true;
    for (let e = node.parentElement; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.1) seen = false;
    }
    if (!seen || node.parentElement.closest('script,style')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((r) => r.width > 0);
    const text = node.textContent.trim().slice(0, 40);
    // A long title may end in dots; what they hide is not a spill.
    const clip = node.parentElement.tagName === 'SPAN' && getComputedStyle(node.parentElement).overflow === 'hidden';
    if (clip && node.parentElement.scrollHeight > node.parentElement.clientHeight + 3) bad.push(`"${text}" is cut short`);
    for (const r of lines) {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(`"${text}" runs off the screen`);
      const button = node.parentElement.closest('[role="button"]');
      const b = button?.getBoundingClientRect();
      if (b && !clip && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 3 || r.bottom > b.bottom + 3)) bad.push(`"${text}" spills out of its button`);
      for (const other of document.querySelectorAll('[role="button"]')) {
        const o = other.getBoundingClientRect();
        const lit = getComputedStyle(other);
        // The road is a button for a screen reader (run 451), under all the words.
        if (other.getAttribute('aria-label')?.startsWith('The road.')) continue;
        if (other.contains(node) || other.closest('[role="dialog"]') || node.parentElement.closest('[role="dialog"]') || lit.pointerEvents === 'none' || Number(lit.opacity) < 0.1) continue;
        if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 5) {
          under.push({ text, by: other.textContent || other.getAttribute('aria-label'), button: other, in: node.parentElement });
        }
      }
      words.push({ text, r, in: node.parentElement });
    }
  }
  // A screen that covers the road covers its words too.
  const cover = [...document.querySelectorAll('#game > div')].find((n) => getComputedStyle(n).zIndex === '5');
  const shown = words.filter((w) => !cover || cover.contains(w.in));
  for (const u of under) {
    const over = !cover || (cover.contains(u.in) && cover.contains(u.button));
    if (over && !u.button.contains(cover)) bad.push(`"${u.text}" lies under the button "${u.by}"`);
  }
  for (const [i, a] of shown.entries()) for (const c of shown.slice(i + 1)) {
    const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left);
    const y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
    // Line boxes of one paragraph overlap by their leading; letters do not.
    if (x > 2 && y > 0.45 * Math.min(a.r.height, c.r.height)) bad.push(`"${a.text}" lies on "${c.text}"`);
  }
  return [...new Set(bad)];
};

/** Each puts one screen up, from a fresh page. */
const SCREENS = {
  journal: () => window.bard.stage.hud.say('A tinker walked beside you and told you which bridge to trust.', 60),
  gift: () => {
    const { hud } = window.bard.stage;
    hud.say('Nine hares sat in a circle, and the smallest left you clover.', 60);
    hud.showGift({ picture: 'leaf', name: 'a stick of charcoal' });
  },
  sign: () => window.bard.stage.hud.showSign(
    { name: 'The Long Willow Road', line: 'A new tune today: Hot Cross Buns', tune: true, fires: { lit: 4, total: 13 } },
    { label: 'Another bookmark', open: () => {} },
  ),
  book: () => window.bard.stage.hud.openBook(),
  'book-2': () => {
    window.bard.stage.hud.openBook();
    window.bard.stage.hud.menuPage.index = 1;
    window.bard.stage.hud.menuPage.draw();
  },
  sheet: () => window.bard.stage.hud.showSheet({
    title: 'The road goes on',
    lines: ['There is a second book in the case, with older tunes in it.'],
    doors: [{ label: 'Open the second book' }, { label: 'Walk this road again' }],
  }),
  practice: () => window.bard.stage.openFreePlay(),
  // With a tune in hand there are three buttons in the row.
  practise: () => {
    const st = window.bard.stage;
    st.journey = { ...st.journey, songChoice: 'buns' };
    st.openFreePlay();
  },
  heart: () => {
    window.bard.stage.openFreePlay();
    window.bard.stage.freePlayScreen.onToggleByHeart();
  },
  recording: () => {
    window.bard.stage.openFreePlay();
    const screen = window.bard.stage.freePlayScreen;
    screen.onRecordButton();
    screen.tap(new PointerEvent('pointerdown', { clientY: 200 }));
    screen.onRecordButton();
  },
  fire: () => {
    const st = window.bard.stage;
    st.journey = {
      ...st.journey, coins: 31, totalCoins: 60, campfires: 9, unlockedInstruments: ['lute', 'reed-flute', 'hand-drum', 'harp', 'hurdy-gurdy'], tunes: ['mary', 'twinkle', 'buns'],
      journal: [
        { s: 1, dayFraction: 0.3, kind: 'busk', line: 'The square filled up. Somebody danced, and somebody else pretended that they had not.' },
        { s: 2, dayFraction: 0.5, kind: 'encounter', line: 'A tinker walked a while beside you and told you which bridge to be kind to.' },
      ],
    };
    st.pose({ s: st.road.lengthM - 1 });
    st.setPhase('resting');
    st.openTonightsPage();
  },
  line: () => {
    SCREENS_fire();
    window.bard.stage.hud.hidePage();
    window.bard.stage.hud.offerCb?.('line');
  },
};

const browser = await launch();
try {
  for (const [width, height] of SIZES) {
    // With motion reduced every fade is over at once, so nothing is waited for.
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
    await page.goto(BASE_URL);
    await page.waitForFunction(() => window.bard?.app.renderer.info.render.frame > 2, null, { timeout: 60000 });
    await page.touchscreen.tap(width / 2, height / 2); // the sound wakes on a tap
    for (const name of Object.keys(SCREENS)) {
      if (process.env.ONLY && process.env.ONLY !== name) continue;
      await page.evaluate(() => {
        const st = window.bard.stage;
        while (st.back());
        st.hud.putSignAway();
        st.hud.clearSay();
      });
      await page.waitForTimeout(700);
      await page.evaluate(`{ const SCREENS_fire = ${SCREENS.fire}; (${SCREENS[name]})(); }`);
      await page.waitForTimeout(name === 'gift' ? 2000 : 900);
      const bad = [...errors.splice(0), ...(await page.evaluate(faults))];
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/big-${name}-${width}x${height}.png` });
      if (bad.length) failed += 1;
      console.log(`${bad.length ? 'FAIL' : 'ok  '} ${width}x${height} ${name}${bad.map((b) => `\n       ${b}`).join('')}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
