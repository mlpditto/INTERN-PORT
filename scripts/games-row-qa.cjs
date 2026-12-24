// V101.368 (owner: "ในจอเล็ก ให้ย้ายปุ่มเกมไปอยู่ด้านล่าง", pick B, mockup-games-row/) on the REAL index.html. Phone (390 + 320): the 4 games
// are one row of short cards with names under History, above the version (🥣 Cereal · 🐺 หมาป่า · 🧊 นับไว · ⚫ ไพ่เงา), same ids and
// handlers, each opens its game; the Schedule goals row keeps 🎯 / 💰 and no game; the row fits 320 px on one line, cards ≥ 44 px tall.
// PC (1024): the row is hidden and the header rail keeps ⚫ 🧊 🐺 🥣.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'bwTourSeen', 'countTourSeen', 'countAnimSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sgTourSeen', 'sgAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all'); localStorage.setItem('cerealCoachSeen', 'all');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });

  const row = () => page.evaluate(() => {
    const r = document.getElementById('u-games-row'), hist = document.getElementById('section-general-work'), foot = document.getElementById('intern-footer-line');
    const bs = [...r.querySelectorAll('.u-game')], rb = r.getBoundingClientRect();
    return { shown: getComputedStyle(r).display, ids: bs.map((b) => b.id), text: bs.map((b) => b.innerText.replace(/\s+/g, '')), on: bs.map((b) => b.getAttribute('onclick')),
      afterHistory: !!(hist.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING), beforeFooter: (() => { let x = r.closest('#u-games-card').nextElementSibling; while (x && x.tagName === 'SCRIPT') x = x.nextElementSibling; return x === foot && r.parentElement.id === 'u-games-body'; })(),   // V101.620: the row sits in the folding Games bar
      oneLine: new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size === 1, rows: [...new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top)))].map((y) => bs.filter((b) => Math.round(b.getBoundingClientRect().top) === y).length), minH: Math.min(...bs.map((b) => b.getBoundingClientRect().height)),
      fits: bs.every((b) => b.getBoundingClientRect().right <= rb.right + 1) && document.documentElement.scrollWidth <= innerWidth,
      noToggle: r.classList.contains('lang-no-toggle'), schGames: document.querySelectorAll('#sch-goals-box .sch-gb-fin').length, schKeeps: !!document.querySelector('#sch-goals-box #sch-fin-btn') };
  });
  const a = await row();
  assert.deepEqual({ shown: a.shown, ids: a.ids, text: a.text, on: a.on }, { shown: 'grid', ids: ['sch-count-btn', 'sch-sn-btn', 'sch-bw-btn', 'sch-r13-btn', 'sch-cereal-btn', 'sch-spot-btn', 'sch-wolf-btn', 'sch-mm-btn', 'sch-sb-btn', 'sch-liar-btn', 'sch-grid-btn', 'sch-house-btn', 'sch-esc-btn', 'sch-party-btn', 'sch-signal-btn', 'sch-mosaic-btn', 'sch-tide-btn', 'sch-fume-btn', 'sch-karaoke-btn', 'sch-snap-btn', 'sch-ich-btn', 'sch-kidney-btn', 'sch-nsaid-btn'], text: ['🧊Count', '🔢Secret', '⚫Shadow', '🪨Carry13', '🥣Cereal', '🪞Memory', '🐺Wolf', '🌙Midnight', '💰Sealed', '🃏Liar', '♟Grid', '🎲House', '🔦Half-Lit', '🎪Party', '📈Signal', '◈Mosaic', '⛵Tide', '🧪Fume', '🎤KARA-O', '💊Snap', '🚨ICH', '🫘Kidney', '🩺NSAID'], on: ['countOpen()', 'secretOpen()', 'bwOpen()', 'rock13Open()', 'cerealOpen()', 'spotOpen()', 'wolfOpen()', 'midnightOpen()', 'sealedOpen()', 'liarOpen()', 'gridOpen()', 'houseOpen()', 'escapeOpen()', 'partyOpen()', 'signalOpen()', 'mosaicOpen()', 'tideOpen()', 'fumeOpen()', 'karaokeOpen()', 'snapOpen()', 'ichOpen()', 'kidneyOpen()', 'nsaidPracticeOpen()'] }, 'phone: the games row, named, same ids + handlers');
  assert.ok(a.afterHistory && a.beforeFooter, 'under History, right above the version (inside the V101.620 Games bar)');
  assert.ok(a.rows.join() === '3,3,3,3,3,3,3,2' && a.minH >= 44 && a.fits && a.noToggle, 'V101.591: 23 games = 7 rows of 3 + 2 · V101.574: 22 games = 7 rows of 3 + 1 · V101.572: 21 games = 7 rows of 3 · V101.534: 20 games = 6 rows of 3 + 2 · V101.519: 19 games = 6 rows of 3 + 1 · V101.496: 18 games = 6 rows of 3 · V101.478: 17 games = 5 rows of 3 + 2 · V101.477: 16 games = 5 rows of 3 + 1 · V101.470: 15 games = 5 rows of 3 · V101.466: 14 games = 4 rows of 3 + 2 · V101.455: 13 games = 4 rows of 3 + 1 · V101.454: 12 games = 4 rows of 3 · V101.453: 11 games = 3 rows of 3 + 2 · V101.422: 10 games = 3 rows of 3 + 1 · V101.412: 9 games = 3 rows of 3 · V101.402: 8 games = 2 rows of 4 (was one line), ≥ 44 px, fits ' + JSON.stringify(a));
  assert.equal(a.schGames, 1, 'the Schedule goals row keeps only 💰 (no game)'); assert.ok(a.schKeeps);
  for (const [id, modal] of [['sch-cereal-btn', 'cerealModal'], ['sch-wolf-btn', 'wolfModal'], ['sch-count-btn', 'countModal'], ['sch-bw-btn', 'bwModal'], ['sch-sn-btn', 'snModal'], ['sch-r13-btn', 'r13Modal'], ['sch-spot-btn', 'spModal'], ['sch-mm-btn', 'mmModal'], ['sch-sb-btn', 'sbModal'], ['sch-grid-btn', 'bgrModal'], ['sch-esc-btn', 'escModal'], ['sch-party-btn', 'ptModal'], ['sch-signal-btn', 'sgModal'], ['sch-mosaic-btn', 'mosModal'], ['sch-tide-btn', 'tvModal'], ['sch-fume-btn', 'fhModal'], ['sch-karaoke-btn', 'karModal'], ['sch-snap-btn', 'snapModal']]) {
    await page.click('#' + id);
    assert.equal(await page.$eval('#' + modal, (m) => getComputedStyle(m).display), 'flex', id + ' opens ' + modal);
    await page.evaluate((m) => { document.getElementById(m).style.display = 'none'; }, modal);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  const n = await row(); assert.ok(n.rows.join() === '3,3,3,3,3,3,3,2' && n.fits, '320 px: 7 rows of 3 + 2, nothing sideways ' + JSON.stringify(n));
  await page.setViewportSize({ width: 1024, height: 800 });
  assert.equal((await row()).shown, 'none', 'PC: the row hides');
  assert.equal(await page.$eval('#u-games-chip', (e) => getComputedStyle(e).display), 'flex', 'PC: the header 🎮 keeps the games');
  await page.click('#u-games-chip');
  assert.deepEqual(await page.evaluate(() => ['u-count-chip', 'u-sn-chip', 'u-bw-chip', 'u-r13-chip', 'u-cereal-chip', 'u-spot-chip', 'u-wolf-chip', 'u-mm-chip', 'u-sb-chip', 'u-liar-chip', 'u-grid-chip', 'u-house-chip', 'u-esc-chip', 'u-party-chip', 'u-signal-chip', 'u-mosaic-chip', 'u-tide-chip', 'u-fume-chip', 'u-karaoke-chip', 'u-snap-chip', 'u-ich-chip', 'u-kidney-chip', 'u-nsaid-chip'].map((id) => !!document.getElementById(id).offsetParent)), [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true], 'PC: all 23 in the 🎮 menu (V101.591 🩺 · V101.574 🫘 · V101.572 🚨 · V101.534 💊 · V101.519 🎤 · V101.496 🧪 · V101.478 ⛵ · V101.477 ◈ · V101.470 📈 · V101.466 🎪 · V101.455 🔦 · V101.454 ♟ · V101.453 🎲 · V101.422 🃏 · V101.412 💰 · V101.402 🌙)');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('games-row-qa: OK — phone: 🥣 Cereal · 🐺 หมาป่า · 🧊 นับไว · ⚫ ไพ่เงา · 🔢 เลขลับ (V101.378) under History, one line, 44 px, each opens its game, Schedule keeps 💰 only; 320 px; PC: row hidden, header rail kept');
})().catch((e) => { console.error(e); process.exit(1); });
