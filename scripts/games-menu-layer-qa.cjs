// V101.585 (owner 2026-12-22 "UI โดนบัง"): the header 🎮 games menu (PC ≥ 768 px) drew UNDER the Games section — #section-profile-combined is
// isolation:isolate (its own layer at level 0), so the menu's z-index 60 counted only inside the card and the Games tiles (position:relative,
// later in the page) painted over it. Now the card has z-index 20 and the menu is at most the window's height with its own scroll.
// On the REAL index.html (boot copied from games-section-qa): every game in the menu is the element under its own centre, at the top of the
// menu and after scrolling it to the end, at 1280×900, 1280×640 and 800×600; the menu stays inside the window.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
/** a setting written just before a reload is now and then not stored yet on the runner (Linux): give the browser a moment */
const settle = (page) => page.waitForTimeout(1200);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };   // V101.479 the 15 s LIFF reload never fires in a test
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const open = async () => { await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' }); await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); }); };
  await open();
  const free = () => page.evaluate(() => {
    const m = document.getElementById('u-games-menu'), mb = m.getBoundingClientRect();
    const items = [...m.querySelectorAll('.btn-sm')].filter((b) => b.offsetParent);
    const seen = [], under = [];
    for (const b of items) {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y < mb.top + 2 || y > mb.bottom - 2) continue;   // scrolled out of the menu: checked from the other end
      const e = document.elementFromPoint(x, y);
      (e && (e === b || b.contains(e)) ? seen : under).push(b.id + (e && !(e === b || b.contains(e)) ? ' under ' + (e.id || e.className) : ''));
    }
    return { n: items.length, seen, under, top: Math.round(mb.top), bottom: Math.round(mb.bottom), vh: innerHeight, z: getComputedStyle(document.getElementById('section-profile-combined')).zIndex };
  });
  for (const [w, h] of [[1280, 900], [1280, 640], [800, 600]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('#u-games-chip');
    assert.equal(await page.isVisible('#u-games-menu'), true, `${w}×${h}: 🎮 opens the menu`);
    await page.$eval('#u-games-menu', (m) => { m.scrollTop = 0; });   // the menu keeps its own scroll from the last time it was open
    const a = await free(), b = { under: [], seen: [] };
    // walk the menu's own scroll half a window at a time to the end (fonts differ by OS, so the middle rows are not always in the first or last view)
    for (let k = 0; k < 40; k++) {
      const more = await page.$eval('#u-games-menu', (m) => { const was = m.scrollTop; m.scrollTop = was + Math.max(40, m.clientHeight / 2); return m.scrollTop > was; });
      if (!more) break;
      const v = await free(); b.under.push(...v.under); b.seen.push(...v.seen);
    }
    assert.equal(a.z, '20', 'the profile card sits above the sections');
    assert.deepEqual([...a.under, ...b.under], [], `${w}×${h}: no game in the menu is covered by the page under it`);
    assert.equal(new Set([...a.seen, ...b.seen].map((s) => s.split(' ')[0])).size, a.n, `${w}×${h}: all ${a.n} games reachable (scrolling the menu to the end)`);
    assert.ok(a.bottom <= a.vh, `${w}×${h}: the menu ends inside the window (${a.top}–${a.bottom} of ${a.vh})`);
    console.log(`  ${w}×${h}: menu ${a.top}–${a.bottom} px of ${a.vh}, ${a.n} games, none covered`);
    if (process.env.GMENU_SHOTS) { await page.$eval('#u-games-menu', (m) => { m.scrollTop = 0; }); await page.screenshot({ path: path.join(process.env.GMENU_SHOTS, `after-${w}x${h}.png`) }); }
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors, [], 'no page errors');
  await browser.close();
  console.log('PASS: 🎮 header games menu above the Games section — every game clickable, the menu inside the window with its own scroll (1280×900, 1280×640, 800×600)');
})().catch((e) => { console.error(e); process.exit(1); });
