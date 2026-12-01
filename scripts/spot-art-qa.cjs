// V101.407 🪞 Memory Fracture · the 🖼 Art category (owner 2026-11-30: famous pictures whose copyright has run out; the three
// drafts one a round by difficulty — 🖼 wall → 🏺 jars → 🧩 one painting) on the REAL index.html, 390×844. Proves: the lobby has
// 💊 Shelf │ 🖼 Art (Thai + Korean on hover), the pick is remembered, the shelf stays the default and plays as before; Art shows
// its own note and "n changes a round"; a game walks 🖼 → 🏺 → 🧩 with the same rail, bets and clocks; the pictures are loaded
// before the 60 s start (every <image> of the scene is a real file that decodes); each scene is one SVG with a tappable cell per
// slot, taps toggle and stop at changes + 2; the reveal marks found / missed / wrong and names every change; the points are
// SpotScene's; 3 rounds end with game_plays spot mode 'art-l<level>'; closing while the pictures load does not reopen the popup;
// with 🌐 Friends the scene rail is not offered (rooms stay on the shelf); 360 × 640 and 320 × 568 at 🥄🥄🥄: the three timed steps
// of all three scenes fit without scrolling.
const assert = require('node:assert/strict');
/** wait until localStorage key = val is stored for the whole file:// origin (a second page of the context reads it), before a reload
    reads it: Chrome hands the write to the browser a moment later, and a page loaded right away read the old value (null) on the runner */
async function stored(ctx, key, val) {
  const p = await ctx.newPage();
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('public/v91.html')).href);
  await p.waitForFunction(([k, v]) => localStorage.getItem(k) === v, [key, val], { timeout: 60000 });   // the browser may hold a burst of writes back for a while
  await p.close();
}

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();   // its own context: stored() opens a second page in it
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    if (!localStorage.getItem('spotSound')) localStorage.setItem('spotSound', 'off');
    localStorage.setItem('intern_theme', 'off');   // no season theme (🎄 turns on by the date)
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const open = async () => {
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => {
      document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
      window.__logs = []; const see = GameLog.see; GameLog.see = function (gm, s) { window.__logs.push(Object.assign({ g: gm }, s)); return see.apply(this, arguments); };
    });
    await page.click('#sch-spot-btn'); await page.waitForSelector('#sp-start');
  };
  await open();
  const cats = () => page.$$eval('#sp-cat button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')));
  /** a real tap in the middle of slot k's own box (a cropped tile's group measures bigger than what shows, so the box is the slot's rect) */
  const tapCell = async (k) => { const r = await page.$eval('#spModal #sp-find .sp-cell[data-k="' + k + '"] > rect', (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await page.mouse.click(r[0], r[1]); };
  const fit = () => page.$eval('#spModal .modal-content', (c) => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1; });

  // the lobby: 💊 Shelf (default) │ 🖼 Art, remembered
  assert.deepEqual(await cats(), ['💊 Shelf*', '🖼 Art']);
  assert.deepEqual(await page.$$eval('#sp-cat button', (b) => b.map((x) => /[฀-๿]/.test(x.title) && /[가-힯]/.test(x.title))), [true, true], 'Thai + Korean on hover');
  assert.equal(await page.$('#sp-artnote'), null); assert.match(await page.textContent('#sp-lv2 small'), /^13 items · 6 changes$/);
  await page.click('#sp-cat-art');
  assert.deepEqual(await cats(), ['💊 Shelf', '🖼 Art*']); assert.equal(await page.evaluate(() => localStorage.getItem('spotCat')), 'art');
  assert.deepEqual(await page.$eval('#sp-artnote', (e) => [e.textContent, /[฀-๿]/.test(e.title) && /[가-힯]/.test(e.title)]), ['🖼 wall → 🏺 jars → 🧩 one painting · 3 rounds', true]);
  assert.deepEqual(await page.$$eval('#spModal .sp-lv small', (s) => s.map((x) => x.textContent)), ['4 changes a round', '6 changes a round', '8 changes a round']);
  await stored(page.context(), 'spotCat', 'art');
  await open(); assert.deepEqual(await cats(), ['💊 Shelf', '🖼 Art*'], 'the pick is remembered · after the reload spotCat = ' + JSON.stringify(await page.evaluate(() => localStorage.getItem('spotCat'))));   // the value read back tells a lost write from a misread one (this failed now and then on the runner)

  // a game: 🖼 wall → 🏺 jars → 🧩 one painting, the same rail and clocks
  await page.click('#sp-lv2'); await page.evaluate(() => SP._step(1e7)); await page.click('#sp-start');
  const KIND = [['wall', '🖼', 4, 3], ['jars', '🏺', 4, 3], ['tiles', '🧩', 4, 5]]; let total = 0;
  for (let r = 1; r <= 3; r++) {
    await page.waitForSelector('#sp-ready');
    const [kind, icon, cols, rows] = KIND[r - 1];
    const v = await page.evaluate(async () => {
      const g = SP._g(), c = g.rounds[g.round - 1], svg = document.querySelector('#spModal .sp-pic svg'), ims = [...svg.querySelectorAll('image')];
      const loaded = await Promise.all([...new Set(ims.map((i) => i.getAttribute('href')))].map((u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im.naturalWidth > 100); im.onerror = () => ok(false); im.src = u; })));
      return { kind: c.kind, cat: g.cat, head: document.querySelector('#spModal .sp-top h3').textContent, left: document.getElementById('sp-left').textContent, cells: svg.querySelectorAll('.sp-cell').length, art: svg.classList.contains('sp-art'), diffs: c.sc.diffs.length, cols: c.sc.cols, rows: c.sc.rows, n: ims.length, loaded, phase: g.phase,
        want: SpotArt.images(c.sc).length, same: JSON.stringify(SpotArt.make(c.kind, g.level, c.seed)) === JSON.stringify(c.sc) };
    });
    assert.deepEqual({ kind: v.kind, cat: v.cat, head: v.head, left: v.left, cells: v.cells, art: v.art, diffs: v.diffs, cols: v.cols, rows: v.rows, phase: v.phase, same: v.same }, { kind, cat: 'art', head: icon + ' Round ' + r + '/3', left: '60', cells: cols * rows, art: true, diffs: 6, cols, rows, phase: 'look', same: true }, 'round ' + r + ': ' + kind);
    assert.ok(v.n > 0 && v.loaded.length === (kind === 'tiles' ? 1 : v.loaded.length) && v.loaded.every(Boolean), 'round ' + r + ': every picture is a real file that decodes ' + JSON.stringify(v.loaded));
    assert.ok(await fit(), 'round ' + r + ': 👀 fits');
    await page.click('#sp-ready'); await page.waitForSelector('#sp-bet-1');
    assert.ok(await page.$eval('#spModal .sp-gone svg', (s) => s.classList.contains('sp-art')), 'the picture is hidden while betting');
    await page.click(r === 2 ? '#sp-bet-15' : '#sp-bet-1'); await page.waitForSelector('#sp-find');
    const plan = await page.evaluate(() => { const g = SP._g(), c = g.rounds[g.round - 1], all = new Set(c.sc.diffs.flatMap((d) => d.cells)); const bad = []; for (let k = 0; k < c.sc.orig.length && bad.length < 9; k++) if (!all.has(k)) bad.push(k); return { hit: c.sc.diffs.map((d) => d.cells[d.cells.length - 1]), bad, max: c.sc.diffs.length + 2 }; });
    // taps toggle; the cap is changes + 2
    await tapCell(plan.bad[0]); assert.equal(await page.$$eval('#sp-taps i.u', (i) => i.length), 1);
    await tapCell(plan.bad[0]); assert.equal(await page.$$eval('#sp-taps i.u', (i) => i.length), 0, 'a second tap undoes it');
    for (const k of plan.bad.slice(0, plan.max + 1)) await page.evaluate((k) => SP.tap(k), k);
    assert.equal(await page.evaluate(() => { const g = SP._g(); return g.rounds[g.round - 1].taps.length; }), Math.min(plan.max, plan.bad.length), 'taps stop at changes + 2');
    for (const k of plan.bad) await page.evaluate((k) => { const g = SP._g(), t = g.rounds[g.round - 1].taps; if (t.includes(k)) SP.tap(k); }, k);
    const mine = plan.hit.slice(0, 5).concat(plan.bad.slice(0, 1)); for (const k of mine) await page.evaluate((k) => SP.tap(k), k);
    assert.ok(await fit(), 'round ' + r + ': 🔍 fits');
    await page.click('#sp-done'); await page.waitForSelector('#sp-next');
    const res = await page.evaluate(() => { const g = SP._g(), c = g.rounds[g.round - 1], svg = document.querySelector('#spModal .sp-pic svg').innerHTML; return { n: c.res.n, wrong: c.res.wrong.length, pts: c.res.pts, gem: c.res.gem, bet: c.bet, list: [...document.querySelectorAll('#sp-list > div')].map((d) => (d.classList.contains('ok') ? '✓' : '·') + d.textContent.slice(1)), says: c.sc.diffs.map((d) => d.say), ok: (svg.match(/stroke="#16a34a"/g) || []).length, miss: (svg.match(/stroke-dasharray="6 4"/g) || []).length, no: (svg.match(/stroke="#dc2626"/g) || []).length, cells: c.sc.diffs.map((d) => d.cells.length), sum: document.getElementById('sp-sum').textContent }; });
    const bet = r === 2 ? 1.5 : 1;
    assert.deepEqual({ n: res.n, wrong: res.wrong, pts: res.pts, bet: res.bet }, { n: 5, wrong: 1, pts: 4 * bet, bet }, 'round ' + r + ': (5 found − 1 wrong) × the bet');
    assert.deepEqual(res.list.map((x) => x.slice(1)), res.says, 'every change is named'); assert.deepEqual(res.list.map((x) => x[0]), ['✓', '✓', '✓', '✓', '✓', '·']);
    assert.equal(res.ok, res.cells.slice(0, 5).reduce((a, b) => a + b, 0), 'found = green on every slot of the change'); assert.equal(res.miss, res.cells[5]); assert.equal(res.no, 1);
    total += 4 * bet;
    await page.click('#sp-next');
  }
  await page.waitForSelector('#sp-final');
  const last = await page.evaluate(() => window.__logs[window.__logs.length - 1]);
  assert.deepEqual({ g: last.g, mode: last.mode, done: last.done, n: last.n, score: last.score, res: last.res }, { g: 'spot', mode: 'art-l2', done: true, n: 3, score: String(total), res: ['5/6', '5/6', '5/6'] });

  // closing while the pictures load does not bring the popup back
  await page.evaluate(() => { SP.lobby(); SP.start(); const ph = SP._g().phase; SP.close(); window.__ph = ph; });
  assert.equal(await page.evaluate(() => window.__ph), 'load'); await page.waitForTimeout(600);
  assert.equal(await page.$eval('#spModal', (m) => m.style.display), 'none', 'closed stays closed');
  // 💊 Shelf plays the shelf as before; 🌐 Friends offers no scene rail
  await page.evaluate(() => { spotOpen(); SP.cat('shelf'); SP.start(); });
  await page.waitForSelector('#sp-ready');
  assert.deepEqual(await page.evaluate(() => { const g = SP._g(), c = g.rounds[0]; return [g.cat, c.kind, document.querySelector('#spModal .sp-pic svg').classList.contains('sp-art'), document.querySelector('#spModal .sp-top h3').textContent, document.querySelectorAll('#spModal .sp-pic svg image').length]; }), ['shelf', '', false, '🪞 Round 1/3', 0]);
  await page.evaluate(() => { SP.lobby(); SP.cat('art'); SP.online(1); });   // this page has no database (V101.408: the rooms list no longer asks for the sign-in without end)
  assert.equal(await page.$('#sp-cat'), null, 'with friends: no scene rail'); assert.match(await page.$eval('#sp-lv2', (b) => b.title), /^13 items · 6 changes$/, 'rooms stay on the shelf');
  await page.evaluate(() => SP.online(0)); assert.deepEqual(await cats(), ['💊 Shelf', '🖼 Art*']);

  // V101.417 (owner 2026-12-01: nothing disappears or appears) each look change really shows on the phone: the slot's pixels in 👀
  // and in 🔍 differ for 🎨 ⚫ 🔍 🌗 🔄, and a slot with no change stays the same pixels
  for (const [kind, lv, fx] of [['wall', 2, 'hue'], ['wall', 2, 'gray'], ['wall', 2, 'zoom'], ['wall', 3, 'dark'], ['wall', 2, 'sibling'], ['jars', 1, 'hue'], ['jars', 1, 'gray'], ['jars', 2, 'zoom'], ['jars', 3, 'dark']]) {
    await page.evaluate((lv) => { SP.lobby(); SP.cat('art'); SP.level(lv); SP.start(); }, lv); await page.waitForSelector('#sp-ready');
    const k = await page.evaluate(([kind, lv, fx]) => { let s = 1; while (!SpotArt.make(kind, lv, s).diffs.some((d) => d.kind === fx)) s++; const c = SP._g().rounds[0]; c.kind = kind; c.seed = s; c.sc = SpotArt.make(kind, lv, s); SP._render();
      const d = c.sc.diffs.find((d) => d.kind === fx), all = c.sc.diffs.flatMap((d) => d.cells); return [d.cells[0], c.sc.orig.findIndex((o, i) => o && !all.includes(i))]; }, [kind, lv, fx]);
    // every picture decoded once (a fresh Image per poll never reported complete in time on the runner)
    await page.evaluate(() => Promise.all([...document.querySelectorAll('#spModal .sp-pic image')].map((i) => { const im = new Image(); im.src = i.getAttribute('href'); return im.decode().catch(() => null); })));
    const px = async () => Promise.all(k.map(async (i) => page.screenshot({ clip: await (await page.$('#spModal .sp-pic .sp-cell[data-k="' + i + '"] > rect')).boundingBox() })));
    // an unchanged slot: the same picture, filter, crop and turn (its pixels can differ by a hair on the runner's renderer, so not pixels)
    const look = (i) => page.evaluate((i) => [...document.querySelectorAll('#spModal .sp-pic .sp-cell[data-k="' + i + '"] :is(image, svg, [filter], [transform])')].map((e) => e.tagName + ['href', 'filter', 'viewBox', 'transform'].map((n) => e.getAttribute(n)).join(',')).join('|'), i);
    await page.waitForTimeout(300); const a = await px(), la = await look(k[1]);
    await page.click('#sp-ready'); await page.waitForSelector('#sp-bet-1'); await page.click('#sp-bet-1'); await page.waitForSelector('#sp-find'); await page.waitForTimeout(300);
    const b = await px(), lb = await look(k[1]);
    assert.ok(!a[0].equals(b[0]), kind + ' ' + fx + ': the changed slot looks different on the phone'); assert.ok(la.length > 0 && la === lb, kind + ' ' + fx + ': an unchanged slot keeps its picture · ' + la + ' → ' + lb);
  }

  // small phones, 🥄🥄🥄: the three timed steps of all three scenes fit, nothing sideways
  for (const [w, h] of [[360, 640], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => { SP.lobby(); SP.level(3); SP.start(); });
    for (let r = 1; r <= 3; r++) {
      await page.waitForSelector('#sp-ready'); assert.ok(await fit(), w + ' × ' + h + ' round ' + r + ': 👀 fits');
      await page.click('#sp-ready'); await page.waitForSelector('#sp-bet-1'); assert.ok(await fit(), w + ' × ' + h + ' round ' + r + ': 🎲 fits');
      await page.click('#sp-bet-1'); await page.waitForSelector('#sp-find'); assert.ok(await fit(), w + ' × ' + h + ' round ' + r + ': 🔍 fits');
      assert.ok(await page.$$eval('#spModal #sp-find .sp-cell', (c) => c.every((x) => { const b = x.getBoundingClientRect(); return b.width >= 28 && b.height >= 28; })), w + ' px round ' + r + ': the slots stay big enough to tap');
      await page.click('#sp-done'); await page.waitForSelector('#sp-next'); await page.click('#sp-next');
    }
    await page.waitForSelector('#sp-final');
  }
  await page.evaluate(() => { SP.lobby(); SP.level(2); SP.cat('shelf'); });
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('spot-art-qa: OK — 💊 Shelf │ 🖼 Art (TH + KR), remembered, shelf default + unchanged; Art: 🖼 wall → 🏺 jars → 🧩 one painting, pictures loaded before the 60 s, a cell per slot, taps toggle + cap, reveal marks + names, SpotScene points, game_plays spot art-l2; closed while loading stays closed; no scene rail with friends; 🎨 ⚫ 🔍 🌗 🔄 change the slot pixels, an unchanged slot keeps them; 360 × 640 + 320 × 568 🥄🥄🥄 timed steps fit');
})().catch((e) => { console.error(e); process.exit(1); });
