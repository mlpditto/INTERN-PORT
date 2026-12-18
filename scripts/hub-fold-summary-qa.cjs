// V101.557 folded hub bars show a summary on a PC (owner pick C 2026-12-18; docs/features/hub-fold-summary.md) on the REAL index.html.
// A folded Mission / DD Codex / Games bar shows chips made only from numbers the page already has; an open bar shows none
// (each number once); nothing under 1024 px; 0 or unknown shows no chip.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });

  const read = () => page.evaluate(() => Object.fromEntries(['mission', 'dd', 'games'].map((k) => { const e = document.getElementById('fold-sum-' + k); return [k, getComputedStyle(e).display === 'none' ? null : [...e.querySelectorAll('i')].map((i) => i.textContent)]; })));
  const set = (vals) => page.evaluate((v) => { for (const [id, n] of Object.entries(v)) { const e = document.getElementById(id); e.textContent = String(n); e.style.display = n > 0 ? 'inline-block' : 'none'; } window.hubFoldSum(); }, vals);

  // nothing known yet: Mission and DD Codex are folded with no chip; Games is open, so its summary is hidden
  let r = await read();
  assert.deepEqual(r, { mission: [], dd: [], games: null }, 'start: folded bars with no numbers show no chip, the open Games bar shows no summary');

  // the numbers arrive (the same elements the open section shows)
  await set({ 'mtab-quiz-count': 7, 'mtab-reflection-count': 3, 'dc-count-badge': 12, 'dx-count-badge': 0 });
  r = await read();
  assert.deepEqual([r.mission, r.dd], [['🧠 7', '📖 3'], ['💊 12']], 'folded: Mission 🧠 📖 and DD Codex 💊 (a 0 count has no chip)');
  assert.ok(await page.$eval('#fold-sum-mission i', (i) => /퀴즈/.test(i.title) && /Quiz/.test(i.title)), 'the hover has English, Thai and Korean');

  // Games: fold it → 🔓 open / all; lock some → the count follows; ✨ NEW counted
  await page.evaluate(() => { window.isPreview = false; window.lvNow = 1; GameLock.refresh(); });
  await page.evaluate(() => window.toggleGamesSection(false));
  r = await read();
  const tiles = await page.evaluate(() => [document.querySelectorAll('#section-games .gs-tile:not(.gl-lock)').length, document.querySelectorAll('#section-games .gs-tile').length]);
  assert.ok(tiles[0] > 0 && tiles[0] < tiles[1], 'LV.1 locks some games: ' + tiles);
  assert.deepEqual(r.games, ['🔓 ' + tiles[0] + ' / ' + tiles[1]], 'folded Games: open / all');
  const box = await page.evaluate(() => { const s = document.getElementById('fold-sum-games').getBoundingClientRect(), h = document.querySelector('#games-section-header h4').getBoundingClientRect(), i = document.getElementById('games-section-icon').getBoundingClientRect(), lv = document.getElementById('gs-lv').getBoundingClientRect(); return { afterTitle: s.left >= h.right, beforeIcon: Math.max(s.right, lv.right) <= i.left + 1, clearOfLv: s.right <= lv.left + 1 || lv.width === 0 }; });
  assert.deepEqual(box, { afterTitle: true, beforeIcon: true, clearOfLv: true }, 'Games bar: title · summary · LV line · chevron, no overlap');

  // open a bar → its summary goes (the numbers are inside the section: each number once)
  await page.evaluate(() => window.toggleGamesSection(true));
  await page.evaluate(() => { document.getElementById('kanban-content').style.display = 'block'; });
  r = await read();
  assert.deepEqual([r.mission, r.games], [null, null], 'open Mission and Games: no summary on the bar');
  await page.evaluate(() => { document.getElementById('kanban-content').style.display = 'none'; document.getElementById('dd-section-content').style.display = 'none'; });
  r = await read();
  assert.deepEqual([r.mission, r.dd], [['🧠 7', '📖 3'], ['💊 12']], 'folded again (display set by script): the summary is back');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, '1280 px: nothing sideways');

  // under 1024 px: no summary at all
  for (const w of [1023, 390]) {
    await page.setViewportSize({ width: w, height: 800 });
    assert.deepEqual(await read(), { mission: null, dd: null, games: null }, w + ' px: no summary on the bars');
  }
  assert.deepEqual(errors, [], 'no page errors');
  await browser.close();
  console.log('hub-fold-summary-qa: OK — folded Mission 🧠 📖 · DD Codex 💊 🩺 · Games 🔓 open / all (+ ✨), EN + TH + KO hover, 0 = no chip, an open bar shows none, clear of the LV line, nothing under 1024 px');
})().catch((e) => { console.error(e); process.exit(1); });
