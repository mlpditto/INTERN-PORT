// V101.462 🧊 Count Fast · the step tutorial (count-anim.js on game-tutor.js; script approved by the owner 2026-12-04, docs/features/count-tutorial.md)
// on the REAL index.html, 390×844 touch phone (+ 320 px and iPad 820×1180). Proves: the first open shows it PAUSED on step 1 (no voice,
// 3 s still) on the real lobby with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside it; 7 steps, each with its voice a1…a7 (one
// ends → the next step) and its caption (EN; TH + KR on hover) while the real screens move as the script says (🟥 / 🧊 cards · 🥄 + ⏱ / 🧘
// rails · the rectangles light one by one · the teacher types 5 and ✓ · the numbered answer + sum · the column heights come up · dots ⏱ 🏆);
// the music ducks under a voice; ⏸ ▶ ⏭ ↺; the demo's pad / cards start nothing; 📄 Rules = the old one-page tour and back; ✕ = for good
// (countAnimSeen), the next open = the lobby; ? replays it (also mid-question: the clock waits, the same question comes back); ▸ Try it:
// a rectangle drawing with 3–5 and a 2 × 2 stack with 5–7 cubes, both counted by the game (CountRules) — right passes, wrong = hint b2 /
// b4, 2nd wrong = the answer screen + Next ▸, then Ready! ▸ Play; no score, no GameLog (no game_plays row); a ?count= invite link skips
// it; reduced motion = still and waits too; 320 px and iPad: nothing sideways, the bar's buttons inside.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4', 't1', 't2', 't3']) assert.ok(fs.statSync(path.resolve('public/count-voice/' + f + '.mp3')).size > 10000, 'count-voice/' + f + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('count-anim.js') && at('count.js') < at('count-anim.js') && at('game-tutor.js') < at('sealed-anim.js'), 'game-tutor.js, then count.js, then count-anim.js (and before sealed-anim.js)');

(async () => {
  const browser = await chromium.launch();
  const mk = async (o = {}) => {
    const page = await browser.newPage({ viewport: o.vp || { width: 390, height: 844 }, isMobile: !o.pad, hasTouch: true, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /count-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /count-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: CGAnim._i(), wait: CGAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('cga-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: CGAnim._played().length }));
  const hl = (q) => page.$eval('#cga ' + q, (e) => e.classList.contains('cga-hl'));
  const fits = (pg) => pg.evaluate(() => { const m = document.querySelector('#countModal .modal-content'), b = document.getElementById('cga-bar').getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && m.scrollWidth <= m.clientWidth + 1 && [...document.querySelectorAll('#cga-bar button')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && x.scrollWidth <= x.clientWidth + 1; }); });

  // ---- the first open: paused on step 1, the real lobby
  await page.evaluate(() => countOpen());
  assert.ok(await page.isVisible('#cga') && await page.isVisible('#cga #cg-rect') && await page.isVisible('#cga #cg-cube'), 'the first open = the tutorial on the real lobby');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^Two games: 🟥 count the Rectangles or 🧊 count the Cubes/);
  const tip = await page.$eval('#cga-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#cga', (e) => e.classList.contains('still')), 'waiting = still');
  assert.ok(await page.isVisible('#cga-start') && await page.isVisible('#cga-rules') && await page.isVisible('#cga-skip') && !(await page.$('#cga-pause')), '▶ Start tutorial · 📄 Rules · ✕');
  assert.equal(await page.textContent('#cga-start'), '▶ Start tutorial');
  const b = await page.$eval('#cga-start', (e) => e.getBoundingClientRect()); assert.ok(b.height >= 48 && b.width >= 200, 'a big button');
  assert.deepEqual(await page.evaluate(() => window.__bgm() && [window.__bgm().paused, window.__bgm().loop]), [false, true], 'the music starts on the open (no change)');
  const look = () => page.evaluate(() => JSON.stringify([CGAnim._i(), CGAnim._wait(), CGAnim._played(), window.__auds.filter((a) => /count-voice\//.test(a.src)).length, document.getElementById('cg-body').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played');
  // 📄 Rules while waiting → the tour, back still waiting
  await page.click('#cga-rules'); assert.ok(await page.isVisible('#cg-tour'), '📄 Rules = the one-page tour');
  await page.click('#cg-tour [aria-label="Close the tour"]'); assert.ok(await page.isVisible('#cga-start'), 'its ✕ comes back, still waiting');
  // the tap plays a1 inside it
  const tapped = await page.evaluate(() => { document.getElementById('cga-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), CGAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');
  assert.ok(await hl('#cg-rect') && await hl('#cg-cube'), 'step 1 marks 🟥 and 🧊');
  assert.equal(await page.textContent('#cga-who'), '🎓 Coach');
  // the demo's buttons start nothing
  await page.evaluate(() => { CG.start('rect'); CG.lv(3); CG.free(1); CG.key(4); CG.ok(); CG.next(); CG.lobby(); });
  assert.deepEqual(await page.evaluate(() => [CG._g(), localStorage.getItem('countLv'), localStorage.getItem('countFree'), CGAnim._i()]), [null, null, null, 0], 'the demo starts no game and changes no setting');

  // ---- the 7 steps, one voice each, the screens moving as the script says
  const order = [];
  for (let k = 0; k < 7; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    if (k === 1) assert.ok(await hl('.cg-rail[aria-label="Level"]') && await hl('.cg-rail[aria-label="Timer"]'), 'step 2: 🥄 + ⏱ / 🧘 rails');
    if (k === 2) {
      assert.match(s.cap, /4 sides/); await page.waitForTimeout(1900);
      const lit = await page.$$eval('#cga #cg-fig rect.lit', (r) => r.length); assert.equal(lit, 1, 'step 3: one rectangle lit at a time');
      const first = await page.$eval('#cga #cg-fig rect.lit', (r) => r.getAttribute('data-x2') + r.getAttribute('data-y2')); await page.waitForTimeout(950);
      assert.notEqual(await page.$eval('#cga #cg-fig rect.lit', (r) => r.getAttribute('data-x2') + r.getAttribute('data-y2')), first, 'and the next one lights');
    }
    if (k === 3) {
      assert.ok(await hl('.cg-pad'), 'step 4: the pad'); await page.waitForTimeout(2200);
      assert.equal(await page.textContent('#cga #cg-ans'), '5', 'the teacher typed 5'); assert.ok(await hl('#cg-ok'), 'then ✓');
    }
    if (k === 4) {
      assert.match(await page.textContent('#cga #cg-res'), /^✓ 5 ถูก/); assert.equal(await page.$$eval('#cga #cg-thumbs .cg-th', (t) => t.length), 5, 'step 5: 5 numbered rectangles');
      assert.match(await page.textContent('#cga #cg-eq'), /= 5 รูป/); assert.ok(await hl('#cg-thumbs') && await hl('#cg-eq'));
      assert.equal(await page.isVisible('#cga #cg-next'), false, 'the real ▸ next is hidden');
    }
    if (k === 5) {
      assert.equal(await page.$$eval('#cga #cg-fig text', (t) => t.length), 0, 'step 6: no heights yet'); await page.waitForTimeout(2100);
      const n1 = await page.$$eval('#cga #cg-fig text', (t) => t.length); assert.ok(n1 >= 1 && n1 < 6, 'the heights come up one column at a time (' + n1 + ')');
      await page.waitForTimeout(3000); assert.deepEqual(await page.$$eval('#cga #cg-fig text', (t) => t.map((x) => x.textContent).join('')), '321211', 'every column\'s height');
    }
    if (k === 6) {
      assert.ok(await hl('.cg-dots') && await hl('#cg-clock') && await hl('#cg-score'), 'step 7: dots, ⏱, 🏆');
      assert.equal(await page.textContent('#cga #cg-score'), '🏆 410'); assert.match(s.cap, /100 \+ 5 × the seconds left/);
      assert.ok(await page.isVisible('#cga-play') && await page.isVisible('#cga-try'), 'the last step: ▸ Play + ▸ Try it');
    }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [6, null, 0.25], 'the last step waits; the music back to 0.25');
  // ⏸ ▶ ⏭ ↺
  await page.click('#cga-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#cga-pause'); s = await v(); assert.deepEqual([s.voice, await page.evaluate(() => CGAnim._paused())], [null, true], '⏸');
  await page.click('#cga-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#cga-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  // 📄 Rules and back
  await page.click('#cga-rules'); assert.ok(await page.isVisible('#cg-tour') && !(await v()).voice, '📄 Rules: the tour, the voice stops');
  await page.keyboard.press('Escape'); assert.ok(await page.isVisible('#cga'), 'Esc there comes back to the tutorial');
  // ✕: for good
  await page.click('#cga-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('countAnimSeen')), '1');
  assert.ok(await page.isVisible('#cg-rect') && !(await page.$('#cga')), '✕ → the lobby');
  await page.evaluate(() => { CG.close(); countOpen(); }); assert.ok(await page.isVisible('#cg-rect') && !(await page.$('#cga')), 'the next open = the lobby');
  // ? replays it, mid-question too: the clock waits, the same question comes back
  await page.click('#cg-rect'); await page.click('.cg-pad button:text-is("1")');
  const q0 = await page.evaluate(() => { const g = CG._g(); return { left: g.left, n: CG._count(g.p), typed: g.typed }; });
  await page.click('#cg-help'); assert.ok(await page.isVisible('#cga-start'), '? replays it (paused)');
  await page.waitForTimeout(2300); assert.equal(await page.evaluate(() => CG._g().left), q0.left, 'the clock waits');
  await page.click('#cga-skip');
  assert.deepEqual(await page.evaluate(() => { const g = CG._g(); return { left: g.left, n: CG._count(g.p), typed: g.typed }; }), q0, 'back to the same question');
  await page.evaluate(() => CG.close());

  // ---- ▸ Try it
  await page.evaluate(() => { window.__logged = []; countOpen(); CG.help(); CGAnim.begin(); for (let k = 0; k < 6; k++) CGAnim.next(); });
  await page.click('#cga-try');
  const t = () => page.evaluate(() => ({ tri: CGAnim._try(), miss: CGAnim._miss(), shown: CGAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('cga-cap').textContent, mode: CGAnim._st().g.p.mode, n: CG._count(CGAnim._st().g.p), typed: CGAnim._st().g.typed }));
  let x = await t(); assert.deepEqual([x.tri, x.voice, x.mode], [0, 'b1.mp3', 'rect'], 'Try it 1: rectangles, voice b1'); assert.match(x.cap, /no score/);
  assert.ok(x.n >= 3 && x.n <= 5, 'an easy drawing: 3–5 rectangles (' + x.n + ')');
  assert.equal(await page.evaluate(() => { const p = CGAnim._st().g.p; return CountRules.rectsIn(p.hs, p.vs, p.W, p.H).length; }), x.n, 'counted by the game\'s own counter');
  assert.ok(await page.$eval('#cga #cg-ok', (e) => e.disabled) && await hl('.cg-pad'), 'the pad is the one to use');
  const wrong = (n) => String(n === 9 ? 8 : n + 1);
  await page.click('.cg-pad button:text-is("' + wrong(x.n) + '")'); assert.equal((await t()).typed, wrong(x.n), 'my own typing on the real pad');
  await page.click('#cga #cg-ok'); x = await t(); assert.deepEqual([x.tri, x.miss, x.voice, x.typed], [0, 1, 'b2.mp3', ''], 'wrong → the hint, voice b2'); assert.match(x.cap, /outer frame and the ones inside/);
  await page.keyboard.press(wrong(x.n)); await page.keyboard.press('Enter'); x = await t();   // the keyboard works too
  assert.deepEqual([x.miss, x.shown, x.voice], [2, true, null], '2nd wrong → the answer');
  assert.equal(await page.$$eval('#cga #cg-thumbs .cg-th', (e) => e.length), x.n, 'every rectangle numbered'); assert.match(x.cap, new RegExp('^It is ' + x.n));
  await page.click('#cga-tnext'); x = await t(); assert.deepEqual([x.tri, x.voice, x.mode], [1, 'b3.mp3', 'cube'], 'Next ▸ → the cubes, voice b3');
  assert.ok(x.n >= 5 && x.n <= 7, 'a 2 × 2 stack with 5–7 cubes (' + x.n + ')');
  assert.equal(await page.evaluate(() => { const p = CGAnim._st().g.p; return p.n === 2 && p.h.flat().reduce((a, b) => a + b, 0); }), x.n, '2 × 2, the sum of the heights');
  await page.evaluate((w) => { CG.key(+w); CG.ok(); }, wrong(x.n)); x = await t(); assert.deepEqual([x.miss, x.voice], [1, 'b4.mp3'], 'wrong → the hint b4'); assert.match(x.cap, /height of each column/);
  for (const d of String(x.n)) await page.click('.cg-pad button:text-is("' + d + '")');
  await page.click('#cga #cg-ok'); x = await t(); assert.deepEqual([x.tri, x.voice], [2, null], 'right → Ready!'); assert.match(x.cap, /^Ready!/);
  assert.match(await page.textContent('#cga #cg-res'), /^✓/);
  await page.click('#cga-play'); assert.ok(await page.isVisible('#cg-rect') && !(await page.$('#cga')), '▸ Play → the lobby');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'count')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.equal(await page.evaluate(() => CG._g()), null, 'no game played');
  // the 2nd wrong on the cubes shows the heights on the columns
  await page.evaluate(() => { CG.help(); CGAnim.begin(); for (let k = 0; k < 6; k++) CGAnim.next(); CGAnim.tryIt(); const n = CG._count(CGAnim._st().g.p); String(n).split('').forEach((d) => CG.key(+d)); CG.ok(); });
  x = await t(); assert.equal(x.tri, 1); await page.evaluate((w) => { CG.key(+w); CG.ok(); CG.key(+w); CG.ok(); }, wrong(x.n));
  assert.equal((await t()).shown, true); assert.ok(await page.isVisible('#cga #cg-topv') && (await page.$$eval('#cga #cg-fig text', (e) => e.length)) >= 3, 'the cubes\' answer: the heights on the columns');
  assert.ok(await fits(page), '390 px: nothing sideways, the bar\'s buttons inside');
  await page.click('#cga-tnext'); assert.match((await t()).cap, /^Ready!/);
  await page.click('#cga-skip'); assert.ok(await page.isVisible('#cg-rect'), '✕ skips the try');
  assert.deepEqual(page.errors, []);

  // ---- a ?count= invite link skips it
  const dl = await mk(); await dl.evaluate(() => applyTabDeepLink(new URLSearchParams('count=1234'))); await dl.waitForTimeout(900);
  assert.deepEqual(await dl.evaluate(() => [!!document.querySelector('#cga'), CGAnim.active(), getComputedStyle(document.getElementById('countModal')).display, (document.getElementById('cg-friends') || {}).className, window.__auds.filter((a) => !a.paused && /count-voice\//.test(a.src)).length]), [false, false, 'flex', 'on', 0], '?count=: the friends tab, no tutorial, no voice');
  assert.deepEqual(dl.errors, []);

  // ---- reduced motion: still, waits too; 320 px; iPad
  for (const o of [{ reduced: true, vp: { width: 320, height: 640 } }, { pad: true, vp: { width: 820, height: 1180 } }]) {
    const rp = await mk(o); const w = o.vp.width;
    await rp.evaluate(() => countOpen());
    if (o.reduced) {
      assert.ok(await rp.$eval('#cga', (e) => e.classList.contains('still')), 'reduced motion: still');
      assert.deepEqual(await rp.evaluate(() => [CGAnim._wait(), CGAnim._played().length]), [true, 0], 'reduced motion: waits for the tap');
    }
    assert.ok(await fits(rp), w + ' px: waiting');
    await rp.click('#cga-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, w + ' px: the tap starts it');
    for (let k = 0; k < 7; k++) { if (k) await rp.evaluate(() => CGAnim.next()); assert.ok(await fits(rp), w + ' px: step ' + (k + 1)); }
    await rp.click('#cga-try'); assert.ok(await fits(rp), w + ' px: Try it');
    const box = await rp.$eval('#cga-bar', (e) => e.getBoundingClientRect().bottom); assert.ok(box <= o.vp.height + 1, w + ' px: the caption box on screen');
    assert.deepEqual(rp.errors, []);
  }
  await browser.close();
  console.log('count-tutorial-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 7 steps a1…a7 in order on the real screens (cards, rails, rectangles lighting, 5 + ✓, numbered answer, heights, dots ⏱ 🏆), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules and back, ✕ = countAnimSeen, ? replays (clock waits), Try it 3–5 rectangles / 2×2 5–7 cubes counted by the game: right / hint b2 b4 / 2nd wrong = answer + Next ▸, Ready! ▸ Play, no GameLog; ?count= skips it; reduced motion; 320 px; iPad 820×1180');
})().catch((e) => { console.error(e); process.exit(1); });
