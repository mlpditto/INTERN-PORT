// V101.426 🧊 Count Fast (owner 2026-12-02: "เล่นซ้ำ ภาพควรต่างไปจากเดิม กัน user จำตัวเลขมาตอบ" · "เล่นอีก กับ เลือกเกม รวบมา inline")
// on the REAL index.html, 390×844 phone. Proves: two games in a row of the same mode + level never show a picture twice (shape
// signature), and no question asks the same answer as the same question of the game before, nor as the question just before it;
// each picture carries a look (colour) and cubes / rectangles may be seen mirrored; the end screen puts ⬅ เกม and ↻ เล่นอีก on one row
// (both work); 320 px fits.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'countTourSeen', 'countAnimSeen']) localStorage.setItem(k, '1');
    localStorage.setItem('intern_theme', 'off'); localStorage.setItem('countFree', '1');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); countOpen(); });

  /** one whole game: every answer right, returns the pictures (shape signature) and the answers in order */
  const play = (mode) => page.evaluate((mode) => {
    CG.start(mode); const out = [];
    for (let i = 0; i < 5; i++) {
      const p = CG._g().p, n = CG._count(p);
      out.push({ n, look: p.look, flip: !!p.flip, sig: p.mode === 'rect' ? Object.keys(p.hs).sort().join(';') + '|' + Object.keys(p.vs).sort().join(';') : p.h.map((r) => r.join('')).join('/') });
      String(n).split('').forEach((d) => CG.key(d)); CG.ok(); CG.next();
    }
    return out;
  }, mode);

  for (const mode of ['cube', 'rect']) {
    const games = []; for (let k = 0; k < 4; k++) games.push(await play(mode));
    const sigs = games.flat().map((q) => q.sig);
    assert.equal(new Set(sigs).size, sigs.length, mode + ': no picture twice in 4 games (' + sigs.length + ')');
    for (let k = 1; k < games.length; k++) games[k].forEach((q, i) => {
      assert.notEqual(q.n, games[k - 1][i].n, mode + ': game ' + (k + 1) + ' question ' + (i + 1) + ' is not the answer of the same question last game');
      if (i) assert.notEqual(q.n, games[k][i - 1].n, mode + ': not the answer of the question just before');
    });
    assert.ok(games.flat().every((q) => q.look >= 0 && q.look <= 4), mode + ': each picture has a look');
    assert.ok(new Set(games.flat().map((q) => q.look)).size > 1, mode + ': the looks vary');
    if (mode === 'rect') assert.ok(games.flat().some((q) => q.flip) && games.flat().some((q) => !q.flip), 'rect: some mirrored, some not');
  }
  // the picture draws its look (cube faces in the look's colours)
  await page.evaluate(() => { CG.start('cube'); });
  const fills = await page.$$eval('#countModal .cg-svg polygon', (p) => [...new Set(p.map((x) => x.getAttribute('fill')))]);
  assert.equal(fills.length, 3, 'three face colours');

  // the end screen: ⬅ เกม + ↻ เล่นอีก on one row
  await page.evaluate(() => { for (let i = 0; i < 5; i++) { const n = CG._count(CG._g().p); String(n).split('').forEach((d) => CG.key(d)); CG.ok(); CG.next(); } });
  const row = await page.evaluate(() => { const r = document.getElementById('cg-endrow'), b = [...r.querySelectorAll('button')]; return { n: b.length, t: b.map((x) => x.textContent), one: new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size === 1 }; });
  assert.deepEqual(row, { n: 2, t: ['⬅ เกม', '↻ เล่นอีก'], one: true }, 'one row: back, play again');
  for (const w of [320]) { await page.setViewportSize({ width: w, height: 640 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' px: nothing sideways'); }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#cg-endrow .cg-go'); assert.ok(await page.evaluate(() => CG._g() && CG._g().i === 0 && !CG._g().end), '↻ starts a new game');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) { const n = CG._count(CG._g().p); String(n).split('').forEach((d) => CG.key(d)); CG.ok(); CG.next(); } });
  await page.click('#cg-endrow .cg-back'); assert.equal(await page.evaluate(() => CG._g()), null, '⬅ back to the game list');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('count-fresh-qa: OK — 4 games × cube + rect: no picture twice, no answer equal to the same question last game or the one before, looks vary, rects mirrored; end: ⬅ เกม · ↻ เล่นอีก on one row (both work), 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
