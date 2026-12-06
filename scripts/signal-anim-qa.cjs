// V101.471 📈 Signal Market · the step tutorial (signal-anim.js on game-tutor.js; script + voices approved by the owner 2026-12-06,
// docs/features/signal-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px). Proves: the first open shows it PAUSED on
// step 1 (no voice, still) on the real board with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside it; 8 steps with their
// voices a1…a8 in order while the real screens move as the approved script says (7 cards + 500 🪙 · the teacher buys ⚡ ×3 · the
// round-3 close with ⚡ +15 % and 💊 −10 % — the locked rules 🫣 Shy / 📣 Crowd · the ▢▢▢ hint sheet · 🔍 Peek + the public badge ·
// the sell at a profit · ⏸ Pause · the end podium + the 7 rules revealed); the music ducks under a voice; the demo's game buttons
// are inert; ⏸ ▶ ⏭ ↺; 📄 Rules = the one-page ❓ tour and back; ✕ = for good (sgAnimSeen), the next open = the lobby; ❓ replays it;
// ▸ Try it: buy ≥ 1 share (a time-out = voice b1, the 2nd miss points at +) · trade ⚡ on the revealed 🫣 hint (the wrong stock = b2;
// 📜 neutral) · 🔍 Peek (time-out = b3; the 2nd miss the teacher peeks ⚡ with Next ▸) · Ready! ▸ Play; NO game_plays row the whole
// time (signal.js log() returns null while the demo is set); reduced motion still + waits; 320 px fits.
// SIGNAL_ANIM_SHOTS=<dir> also saves the key screens for the owner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.SIGNAL_ANIM_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'b1', 'b2', 'b3', 't1', 't7']) assert.ok(fs.statSync(path.resolve('public/signal-voice/' + f + '.mp3')).size > 10000, 'signal-voice/' + f + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
assert.ok(html.includes('(V101.471)</title>'), 'the title is V101.471');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('signal-anim.js') && at('signal.js') < at('signal-anim.js'), 'game-tutor.js, then signal.js, then signal-anim.js');
assert.ok(html.includes('<script src="signal-anim.js?v=V101.471" defer></script>'), 'signal-anim.js?v=V101.471');

(async () => {
  const browser = await chromium.launch();
  const mk = async (o = {}) => {
    const page = await browser.newPage({ viewport: o.vp || { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'sgTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('sgSound', 'on');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /signal-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /signal-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  const v = () => page.evaluate(() => ({ i: SGAnim._i(), wait: SGAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('sga-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: SGAnim._played().length }));
  const hl = (q) => page.$eval('#sga ' + q, (e) => e.classList.contains('sga-hl'));
  const st = (expr) => page.evaluate((x) => { const s = SGAnim._st(); return eval(x); }, expr);
  const fits = (pg) => pg.evaluate(() => { const m = document.querySelector('#sgModal .modal-content'), b = document.getElementById('sga-bar').getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && m.scrollWidth <= m.clientWidth + 1 && [...document.querySelectorAll('#sga-bar button')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && x.scrollWidth <= x.clientWidth + 1; }); });

  // ---- the first open: paused on step 1, the real board (owner rule V101.460)
  await page.evaluate(() => signalOpen());
  assert.ok(await page.isVisible('#sga') && await page.isVisible('#sga #sg-grid'), 'the first open = the tutorial on the real board');
  assert.equal(await page.$$eval('#sga #sg-grid .sg-st', (b) => b.length), 7, 'the 7 sector cards');
  assert.match(await page.textContent('#sga #sg-cash'), /^🪙 500/, '500 🪙 on screen');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^A market of 7 stocks/);
  const tip = await page.$eval('#sga-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#sga', (e) => e.classList.contains('still')), 'waiting = still');
  assert.ok(await page.isVisible('#sga-start') && await page.isVisible('#sga-rules') && await page.isVisible('#sga-skip') && !(await page.$('#sga-pause')), '▶ Start tutorial · 📄 Rules · ✕');
  const bb = await page.$eval('#sga-start', (e) => e.getBoundingClientRect()); assert.ok(bb.height >= 48 && bb.width >= 200, 'a big button');
  assert.deepEqual(await page.evaluate(() => window.__bgm() && [window.__bgm().paused, window.__bgm().loop]), [false, true], 'the music starts on the open');
  const look = () => page.evaluate(() => JSON.stringify([SGAnim._i(), SGAnim._wait(), SGAnim._played(), document.getElementById('sg-body').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(2500); assert.equal(await look(), before, '2.5 s later: the same, nothing played');
  assert.equal(await page.$eval('#sga #sg-buy0', (e) => getComputedStyle(e).pointerEvents), 'none', 'the demo board is inert');
  assert.ok(!(await page.$('#sga #sg-help')) || !(await page.isVisible('#sga #sg-help')), '❓ is hidden inside the tutorial');
  await shot('sga-wait');
  // 📄 Rules while waiting → the one-page tour, back still waiting
  await page.click('#sga-rules'); assert.ok(await page.isVisible('#sg-tour'), '📄 Rules = the one-page tour (t1…t7 untouched)');
  await page.click('#sg-tour [aria-label="Close the tour"]'); assert.ok(await page.isVisible('#sga-start'), 'its ✕ comes back, still waiting');
  // the tap plays a1 inside it
  const tapped = await page.evaluate(() => { document.getElementById('sga-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), SGAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');
  assert.ok(await hl('#sg-grid') && await hl('#sg-cash'), 'step 1 marks the board and the cash');
  assert.equal(await page.textContent('#sga-who'), '🎓 Coach');

  // ---- the 8 steps, a1…a8 in order, the screens moving as the approved script says
  const order = [];
  for (let k = 0; k < 8; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    if (k === 1) {
      await page.waitForTimeout(2900);
      assert.equal(await st('s.g.hold[0][0]'), 3, 'step 2: the teacher bought ⚡ ×3');
      assert.match(await page.textContent('#sga #sg-cash'), /^🪙 200/, 'cash down to 200');
      assert.equal(await page.textContent('#sga #sg-mine0'), '3', 'the shares on the card');
    }
    if (k === 2) {
      assert.ok(await page.isVisible('#sga #sg-close'), 'step 3: the close screen');
      assert.equal(await page.textContent('#sga #sg-ctitle'), 'Round 3 · the close');
      assert.deepEqual(await st('[s.ui.out.pct[0], s.ui.out.pct[2]]'), [15, -10], 'the locked rules fire: ⚡ 🫣 +15 (nobody bought it) · 💊 📣 −10 (dumped)');
      assert.deepEqual(await page.$$eval('#sga .sga-hl', (e) => e.map((x) => x.className.replace(' sga-hl', ''))), ['sg-close'], 'the glow sits on the close screen, not the header ✕ (same id)');
      await shot('sga-close');
    }
    if (k === 3) {
      assert.ok(await page.isVisible('#sga #sg-sheet'), 'step 4: the hint sheet');
      const hints = await page.$$eval('#sga .sg-hint small', (e) => e.map((x) => x.textContent));
      assert.equal(hints.length, 7, 'all 7 stocks on the sheet');
      assert.ok(hints.every((t2) => t2.includes('▢▢▢')), '▢▢▢ blanks everywhere at 25 %');
      const full = await page.evaluate(() => [0, 1, 2, 3, 4, 5, 6].map((j) => SignalRules.sentence(SGAnim._st().g, j)));
      hints.forEach((t2, j) => assert.equal(t2.split(' ').length, full[j].split(' ').length, 'rule 10: the word count kept (stock ' + j + ')'));
      await shot('sga-hint');
    }
    if (k === 4) {
      await page.waitForTimeout(1700);
      assert.equal(await st('s.g.peekAt[0][0]'), 2, 'step 5: the teacher peeked ⚡ (one reveal early)');
      assert.equal(await page.textContent('#sga #sg-pk0'), '🔍1 used', 'the badge is public');
      await page.waitForTimeout(1600);
      assert.ok(await page.isVisible('#sga #sg-sheet'), 'then her sheet opens');
      assert.match(await page.textContent('#sga #sg-hint0'), /piece 2\/4/, '⚡ reads one piece ahead');
    }
    if (k === 5) {
      await page.waitForTimeout(3000);
      assert.equal(await st('s.g.hold[0][0]'), 0, 'step 6: the teacher sold her ⚡');
      assert.match(await page.textContent('#sga #sg-cash'), /^🪙 527/, 'sold 3 × 109 = +327 → 527 🪙');
      assert.ok(await hl('#sg-strip'), 'the wealth strip marked');
    }
    if (k === 6) { assert.ok(await page.isVisible('#sga #sg-paused'), 'step 7: the ⏸ screen'); await shot('sga-pause'); }
    if (k === 7) {
      assert.ok(await page.isVisible('#sga #sg-pod'), 'step 8: the podium');
      const revs = await page.$$eval('#sga .sg-rul', (e) => e.map((x) => x.textContent));
      assert.equal(revs.length, 7, 'the 7 rules revealed');
      assert.ok(/Shy/.test(revs[0]) && /Crowd/.test(revs[2]), 'the locked rules named at the end');
      assert.ok(await page.isVisible('#sga-play') && await page.isVisible('#sga-try'), 'the last step: ▸ Play + ▸ Try it');
      await shot('sga-end');
    }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'].map((x) => x + '.mp3'), 'the voices in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [7, null, 0.25], 'the last step waits; the music back to 0.25');
  assert.equal(await page.evaluate(() => SG._g()), null, 'the demo started no real game');
  // ⏸ ▶ ⏭ ↺
  await page.click('#sga-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#sga-pause'); s = await v(); assert.deepEqual([s.voice, await page.evaluate(() => SGAnim._paused())], [null, true], '⏸');
  await page.click('#sga-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#sga-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  // 📄 Rules and back
  await page.click('#sga-rules'); assert.ok(await page.isVisible('#sg-tour') && !(await v()).voice, '📄 Rules: the tour, the voice stops');
  await page.click('#sg-tnext'); assert.ok(await page.isVisible('#sga'), 'the tour\'s ▸ Start comes back to the tutorial');
  // ✕: for good
  await page.click('#sga-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('sgAnimSeen')), '1');
  assert.ok(await page.isVisible('#sg-start') && !(await page.$('#sga')), '✕ → the lobby');
  await page.evaluate(() => { SG.K.close(); signalOpen(); }); assert.ok(await page.isVisible('#sg-start') && !(await page.$('#sga')), 'the next open = the lobby');
  // ❓ replays it
  await page.click('#sg-help'); assert.ok(await page.isVisible('#sga-start'), '❓ replays it (paused)');

  // ---- ▸ Try it: buy · use the 🫣 hint · 🔍 Peek — the miss hints b1 · b2 · b3
  await page.evaluate(() => { SGAnim.begin(); for (let k = 0; k < 7; k++) SGAnim.next(); });
  await page.click('#sga-try');
  const t = () => page.evaluate(() => ({ tri: SGAnim._try(), miss: SGAnim._miss(), shown: SGAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('sga-cap').textContent }));
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, null], 'Try it 1: buy — no voice of its own'); assert.match(x.cap, /no score/);
  assert.equal(await st('s.g.deal[0]'), 0, 'the try night locks ⚡ = 🫣 Shy (pool 0)');
  assert.ok(await st('SignalRules.revealLevel(s.g)') === 1, 'round 4: the first hint is open');
  await shot('sga-try');
  // a time-out = the miss voice b1; the 2nd points at +
  await page.evaluate(() => SG._demo.tap('timeout')); x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b1.mp3'], 'time-out → hint b1'); assert.match(x.cap, /Tap \+/);
  await page.evaluate(() => SG._demo.tap('timeout')); x = await t(); assert.equal(x.miss, 2, 'the 2nd miss');
  assert.ok(await hl('#sg-buy0'), 'the teacher points at the + button');
  await page.click('#sga #sg-buy1');
  x = await t(); assert.equal(x.tri, 1, 'a real buy → beat 2');
  assert.equal(await st('s.g.hold[0][1]'), 1, 'the share is really held (💻 ×1)');
  // beat 2: the wrong stock = b2; 📜 neutral; ⚡ = right
  assert.match(x.cap, /⚡ Energy hint/);
  await page.click('#sga #sg-hints'); assert.ok(await page.isVisible('#sga #sg-sheet'), '📜 opens the sheet (neutral)');
  assert.ok((await page.textContent('#sga #sg-hint0')).includes('▢▢▢'), 'the ⚡ hint is part-open');
  await page.click('#sga #sg-cont'); assert.equal((await t()).tri, 1, 'closing it is neutral too');
  await page.click('#sga #sg-buy1'); x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [1, 1, 'b2.mp3'], 'the wrong stock → hint b2'); assert.match(x.cap, /quiet round/);
  await page.click('#sga #sg-buy0'); x = await t(); assert.equal(x.tri, 2, 'trading ⚡ on the hint → beat 3');
  // beat 3: time-out b3 twice → the teacher peeks ⚡ with Next ▸
  assert.match(x.cap, /🔍 Peek/);
  await page.evaluate(() => SG._demo.tap('timeout')); x = await t(); assert.deepEqual([x.miss, x.voice], [1, 'b3.mp3'], 'time-out → hint b3'); assert.match(x.cap, /costs nothing/);
  await page.evaluate(() => SG._demo.tap('timeout')); x = await t();
  assert.deepEqual([x.shown, x.tri], [true, 2], 'the 2nd miss: the teacher does it'); assert.match(x.cap, /teacher peeks ⚡/);
  assert.equal(await st('s.g.peekAt[0][0] > 0'), true, 'the peek really happened');
  assert.ok(await page.isVisible('#sga #sg-sheet') && await page.isVisible('#sga-tnext'), 'the sheet shows with Next ▸');
  await page.click('#sga-tnext'); x = await t(); assert.equal(x.tri, 3); assert.match(x.cap, /^Ready!/);
  assert.ok(await fits(page), '390 px: nothing sideways, the bar\'s buttons inside');
  await page.click('#sga-play'); assert.ok(await page.isVisible('#sg-start') && !(await page.$('#sga')), '▸ Play → the lobby');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g2) => g2 === 'signal')), [], 'NO game_plays row during the whole tutorial (log() is null while the demo is set)');
  assert.deepEqual(await page.evaluate(() => [SG._g(), localStorage.getItem('sgStats')]), [null, null], 'no game played, nothing saved');
  // the clean path: a player who just does the three beats (buy → ⚡ → peek any card)
  await page.evaluate(() => { SG.K.help(); SGAnim.begin(); for (let k = 0; k < 7; k++) SGAnim.next(); SGAnim.tryIt(); });
  await page.click('#sga #sg-buy0'); assert.equal((await t()).tri, 1, 'clean: bought ⚡ at once');
  await page.click('#sga #sg-sell0'); assert.equal((await t()).tri, 2, 'clean: selling ⚡ also uses the hint');
  await page.click('#sga #sg-peek3'); x = await t(); assert.equal(x.tri, 3, 'clean: 🔍 on any card → Ready!');
  assert.equal(await st('s.g.peekAt[0][3] > 0'), true, 'the clean peek really happened');
  assert.ok(!(await page.isVisible('#sga #sg-sheet')), 'Ready! closes the sheet (it stays open only on the teacher-reveal path)');
  await page.click('#sga-skip'); assert.ok(await page.isVisible('#sg-start'), '✕ skips the try');
  await page.evaluate(() => SG.K.close());
  assert.deepEqual(page.errors, []);

  // ---- ❓ mid-night: the tutorial holds the running night (clock + bots + prices), ▸ Play resumes it
  await page.evaluate(() => { signalOpen(); SG.K.start(4242); SG._speed(25, 60); });
  await page.waitForTimeout(400);
  await page.evaluate(() => SG.K.help()); assert.ok(await page.isVisible('#sga-start'), '❓ mid-night opens the tutorial');
  const held = await page.evaluate(() => [SG._ui().left, JSON.stringify(SG._g().cur), SG._g().r]);
  await page.waitForTimeout(700);
  assert.deepEqual(await page.evaluate(() => [SG._ui().left, JSON.stringify(SG._g().cur), SG._g().r]), held, 'the night stands still under the tutorial');
  await page.evaluate(() => SGAnim.stop());
  assert.ok(await page.isVisible('#sg-grid'), '▸ Play returns to the live night');
  await page.evaluate(() => SG.K.close());
  assert.deepEqual(page.errors, []);

  // ---- reduced motion: still, waits too; 320 px
  const rp = await mk({ reduced: true, vp: { width: 320, height: 640 } });
  await rp.evaluate(() => signalOpen());
  assert.ok(await rp.$eval('#sga', (e) => e.classList.contains('still')), 'reduced motion: still');
  assert.deepEqual(await rp.evaluate(() => [SGAnim._wait(), SGAnim._played().length]), [true, 0], 'reduced motion: waits for the tap');
  assert.ok(await fits(rp), '320 px: waiting');
  await rp.click('#sga-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, '320 px: the tap starts it');
  for (let k = 0; k < 8; k++) { if (k) await rp.evaluate(() => SGAnim.next()); assert.ok(await fits(rp), '320 px: step ' + (k + 1)); }
  await rp.evaluate(() => SGAnim.tryIt()); assert.ok(await fits(rp), '320 px: Try it');
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('signal-anim-qa: OK — first open paused (no voice) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 8 steps a1…a8 in order on the real screens (7 cards + 500 🪙, ⚡ ×3 bought, close 3 ⚡ +15/💊 −10 by the locked 🫣/📣, ▢▢▢ sheet ×7, 🔍 used badge + piece 2/4, sell → 527 🪙, ⏸ screen, end podium + 7 rules), music ducked, demo inert, ⏸ ▶ ⏭ ↺, 📄 Rules and back, ✕ = sgAnimSeen, next open = lobby, ❓ replays; Try it: buy (time-out b1, 2nd miss points at +), ⚡ on the 🫣 hint (wrong stock b2, 📜 neutral), 🔍 Peek (time-out b3, 2nd miss = the teacher peeks with Next ▸), Ready! ▸ Play, clean path too; NO game_plays; ❓ mid-night holds clock + bots + prices; reduced motion; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
