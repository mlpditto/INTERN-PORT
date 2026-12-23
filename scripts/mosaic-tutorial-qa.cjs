// V101.494 ◈ Mosaic Auction · the step tutorial (mosaic-anim.js, MOSAnim on game-tutor.js; owner-approved script 2026-12-08,
// docs/features/mosaic-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px and an iPad for the fit). Proves: the first
// open shows it PAUSED on step 1 (no voice, 3 s still) on the real screen with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1
// inside it; 9 steps, each with its voice a1…a9 and its caption (EN; TH + KR on hover), each marking the place it explains (header +
// ⏱ · My board preview + the 8 lines · the seats lock one by one · ● → Lock ● · 3 + 1 → Seal bid · 4 · Bidding → Sealed + "every
// coin is paid · 0 = bottom" · the reveal ● 3 · 4 / ▲ 2 · Secret / ■ 1 · 2 · the Secret + 3 ● tiles to a hidden seat (?) — never
// "You" · Round history, then the end picture); the music ducks; the clock stands still; ⏸ ▶ ⏭ ↺; the demo starts nothing;
// 📄 Rules = the rules page and back; ✕ = for good (mosAnimSeen); ❓ replays it; ▸ Try it (nothing counted or saved, no game_plays row):
// ● = hint b3, ▲ + Lock → b2 · 5 = hint b5 + the coins come back, 2 + 2 = 4 → b4 · ● on the reveal = hint b7, ▲ → b6 "Ready!" ▸ Play;
// the 2nd miss on the coins taps 3 + 1 (Next ▸), the 2nd miss on the reveal marks ▲ (Next ▸); after ✕ / ▸ Play no demo seat, coin
// or reveal is left in the real game. MOSA_SHOTS=<dir> saves the 9 steps + the try stages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.MOSA_SHOTS || '';

const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('mosaic-anim.js') && at('mosaic.js') < at('mosaic-anim.js') && at('mosaic-rules.js') < at('mosaic-anim.js'), 'game-tutor.js, mosaic-rules.js, mosaic.js, then mosaic-anim.js');
const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const anim = fs.readFileSync(path.resolve('public/mosaic-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(anim.includes("'" + f + "'"), 'mosaic-anim.js uses the voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/mosaic-voice/' + f + '.mp3')));

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const mk = async (vp, touch) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'mosTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /mosaic-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /mosaic-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: MOSAnim._i(), wait: MOSAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('mosa-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: MOSAnim._played().length }));
  const hl = (q) => page.$eval('#mosa ' + q, (e) => e.classList.contains('mosa-hl'));
  const txt = (q) => page.$eval('#mosa ' + q, (e) => e.textContent.replace(/\s+/g, ' ').trim());
  const seatStates = () => page.$$eval('#mosa #mos-seats .mos-seat', (n) => n.map((x) => x.querySelector('.bs') ? x.querySelector('.bs').textContent : ''));
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // ---- the first open: paused on step 1 on the real screen
  await page.evaluate(() => mosaicOpen());
  assert.ok(await page.isVisible('#mosa') && await page.isVisible('#mosa #mos-seats') && await page.isVisible('#mosa .mos-shapes'), 'the first open = the tutorial on the real screen');
  assert.equal(await page.$$eval('#mosa #mos-seats .mos-seat', (n) => n.length), 6, '6 seats: You + 5 bots');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^7 rounds · each: Choose a shape → Place your bid → Round reveal/);
  const tip = await page.$eval('#mosa-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.isVisible('#mosa-start') && await page.isVisible('#mosa-rules') && await page.isVisible('#mosa-skip'), '▶ Start tutorial · 📄 Rules · ✕');
  const look = () => page.evaluate(() => JSON.stringify([MOSAnim._i(), MOSAnim._wait(), MOSAnim._played(), document.getElementById('mosa').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played (the clock stands still)');
  await page.evaluate(() => { MOS.pick(0); MOS.lock(); MOS.coin(0); MOS.seal(); MOS.next(); MOS.panel('board'); });
  assert.deepEqual(await page.evaluate(() => [MOS._g(), localStorage.getItem('mosStats'), MOSAnim._i()]), [null, null, 0], 'the demo starts no game and writes no stat');
  await page.click('#mosa-rules'); assert.ok(await page.isVisible('#mos-rulelist'), '📄 Rules = the rules page');
  assert.equal(await page.$$eval('#mos-rulelist li', (r) => r.length), 6, 'the rules page keeps its 6 lines');
  await page.click('#mos-rback'); assert.ok(await page.isVisible('#mosa-start'), 'its Back comes back to the tutorial, still waiting');
  await page.evaluate(() => localStorage.removeItem('mosAnimSeen'));
  const tapped = await page.evaluate(() => { document.getElementById('mosa-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), MOSAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');

  // ---- the 9 steps, one voice each, each marking its place on the real screen
  const order = [];
  for (let k = 0; k < 9; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    assert.ok(/[฀-๿]/.test(await page.$eval('#mosa-cap', (e) => e.title)), 'step ' + (k + 1) + ': Thai on hover');
    if (k === 0) {
      assert.ok(await hl('#mos-rcard') && await page.$eval('#mosa #mos-rcard', (e) => !!e.querySelector('.mos-head') && !!e.querySelector('#mos-tm')), 'step 1 marks the header + ⏱');
      assert.equal(await page.$$eval('#mosa .mosa-hl', (n) => n.length), 1, 'V101.536: ONE frame round the header card, not two');
      assert.ok(await page.evaluate(() => { const box = document.querySelector('#mosa #mos-rcard').getBoundingClientRect(), t = document.querySelector('#mosa #mos-title').getBoundingClientRect(), s = document.querySelector('#mosa #mos-tm .t').getBoundingClientRect(), ph = document.querySelector('#mosa #mos-phase'); return t.left - box.left >= 12 && box.right - Math.max(s.right, ph.getBoundingClientRect().right) >= 12 && ph.scrollWidth <= ph.clientWidth + 1; }), 'V101.536: ≥ 12 px inside the frame on both sides, "Choose a shape" not cut');
      assert.match(await txt('.mos-head'), /^Round 1 of 7 ?Choose a shape/, '"Round 1 of 7 · Choose a shape"');
    }
    if (k === 1) {
      assert.ok(await hl('#mos-board'), 'step 2 marks My board');
      assert.deepEqual(await page.$$eval('#mosa .mos-cell', (c) => c.map((x) => x.textContent).join('')), '●▲■■■●▲▲●', 'the 3×3 preview: ● ▲ ■ / ■ ■ ● / ▲ ▲ ●');
      await page.waitForTimeout(1700);
      assert.equal(await page.$$eval('#mosa .mos-cell.mosa-ln', (c) => c.length), 3, 'a line lights up');
    }
    if (k === 2) {
      assert.ok(await hl('#mos-seats'), 'step 3 marks the seats row');
      const a = await seatStates(); await page.waitForTimeout(2600); const b = await seatStates();
      assert.ok(a.filter((x) => x === 'Locked').length < b.filter((x) => x === 'Locked').length, 'the bots lock one by one: ' + a + ' → ' + b);
    }
    if (k === 3) {
      assert.ok(await hl('.mos-shapes'), 'step 4 marks the shapes');
      await page.waitForTimeout(1700); assert.equal(await txt('#mos-lock'), 'Lock ●', 'the teacher taps ● → Lock ●');
      await page.waitForTimeout(1500); assert.match(await txt('#mos-msg'), /^Choice locked · waiting…$/, '→ Choice locked · waiting…');
    }
    if (k === 4) {
      assert.ok(await hl('#mos-coins'), 'step 5 marks My coins');
      assert.deepEqual(await page.$$eval('#mosa .mos-coin', (c) => c.map((x) => x.textContent).join(' ')), '1 1 1 2 2 2 3 3 5 10', 'My coins: 1 1 1 2 2 2 3 3 5 10 = 30');
      await page.waitForTimeout(3000); assert.equal(await txt('#mos-seal'), 'Seal bid · 4', 'the teacher taps 3 + 1 → Seal bid · 4');
      assert.ok(await hl('#mos-seal'), 'and Seal bid is marked');
    }
    if (k === 5) {
      assert.ok(await hl('#mos-seats'), 'step 6 marks the seats');
      assert.ok((await seatStates()).includes('Bidding'), 'Bidding …');
      await page.waitForTimeout(5600);
      assert.deepEqual(await seatStates(), ['Sealed', 'Sealed', 'Sealed', 'Sealed', 'Sealed', 'Sealed'], '… → Sealed');
      assert.match(await txt('#mosa-note'), /^Every coin you seal is paid · 0 = bottom group/, '"every coin you seal is paid" · "0 = bottom group"');
    }
    if (k === 6) {
      assert.ok(await hl('#mos-rv'), 'step 7 marks the reveal');
      assert.deepEqual(await page.$$eval('#mosa #mos-rv > div', (d) => d.map((x) => [...x.children].slice(0, 3).map((e) => e.textContent).join(' '))), ['● 3 chose 4', '▲ 2 chose Secret', '■ 1 chose 2'], '● 3 chose · 4 · ▲ 2 chose · Secret · ■ 1 chose · 2');
    }
    if (k === 7) {
      assert.ok(await hl('#mos-pr1'), 'step 8: Secret on ▲ glows');
      await page.waitForTimeout(3500);
      assert.equal(await txt('#mosa-fly'), '●●● → ?', '3 ● tiles fly to a hidden seat (?)');
      const all = await page.$eval('#mosa', (e) => e.innerText);
      assert.ok(!/You (won|win)|winner/i.test(all), 'rule 11: the winner never shows (not even "You")');
    }
    if (k === 8) {
      assert.ok(await hl('#mos-hist'), 'step 9 marks Round history');
      await page.waitForTimeout(5200);
      assert.match(await txt('#mos-final'), /^🏆 You win/, 'then the end picture: the result');
      assert.ok(await hl('#mos-board') && await page.isVisible('#mosa #mos-places'), 'my board laid for the most lines + the places');
      assert.ok(!(await page.$('#mosa #mos-again')) && await page.isVisible('#mosa-play') && await page.isVisible('#mosa-try'), 'one ▸ Play (the Coach\'s) + ▸ Try it');
    }
    await shot('mosa-step' + (k + 1));
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, VOICES.slice(0, 9).map((x) => x + '.mp3'), 'the voices a1…a9 in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [8, null, 0.25], 'the last step waits; the music back to 0.25');
  await page.click('#mosa-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#mosa-pause'); assert.deepEqual([(await v()).voice, await page.evaluate(() => MOSAnim._paused())], [null, true], '⏸');
  await page.click('#mosa-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#mosa-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  await page.click('#mosa-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('mosAnimSeen')), '1', '✕ writes mosAnimSeen');
  assert.ok(await page.isVisible('#mos-start') && !(await page.$('#mosa')), '✕ → the lobby');
  assert.equal(await page.textContent('#mos-start'), '▸ Play with bots');
  await page.evaluate(() => { MOS.K.close(); mosaicOpen(); }); assert.ok(await page.isVisible('#mos-start') && !(await page.$('#mosa')), 'the next open = the lobby');
  await page.click('#mos-help'); assert.ok(await page.isVisible('#mosa-start'), '❓ replays it (paused)');
  await page.click('#mosa-skip');

  // ---- ▸ Try it: real moves on the real screen, nothing counted
  const toTry = () => page.evaluate(() => { mosaicOpen(); MOS.K.lobby(); MOS.K.help(); MOSAnim.begin(); for (let k = 0; k < 8; k++) MOSAnim.next(); MOSAnim.tryIt(); });
  const t = () => page.evaluate(() => ({ tri: MOSAnim._try(), miss: MOSAnim._miss(), shown: MOSAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('mosa-cap').textContent }));
  await page.evaluate(() => { window.__logged = []; }); await toTry();
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, 'b1.mp3'], 'Try it 1 says b1'); assert.match(x.cap, /tap ▲ Triangle, then Lock/);
  assert.ok(await page.$eval('#mosa', (e) => e.classList.contains('mosa-try')), 'the try screen is live');
  await shot('mosa-try1');
  await page.click('#mosa #mos-sh0'); await page.click('#mosa #mos-lock');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b3.mp3'], 'another shape = hint b3'); assert.match(x.cap, /3 corners/);
  assert.ok(await page.isVisible('#mosa #mos-lock'), 'the lock stays open: try again');
  await page.click('#mosa #mos-sh1'); await page.click('#mosa #mos-lock');
  x = await t(); assert.deepEqual([x.tri, x.voice], [1, 'b2.mp3'], '▲ locked → stage 2, b2'); assert.match(x.cap, /exactly 4/);
  assert.match(await txt('#mos-for'), /Your shape ▲/, 'my shape ▲');
  await shot('mosa-try2');
  await page.click('#mosa #mos-c8'); await page.click('#mosa #mos-seal');   // 5: no change
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [1, 1, 'b5.mp3'], '5 ≠ 4 = hint b5 (no change)');
  assert.equal(await txt('#mos-seal'), 'Seal bid · 0', 'the coins come back');
  await page.click('#mosa #mos-c3'); await page.click('#mosa #mos-c4'); await page.click('#mosa #mos-seal');   // 2 + 2
  x = await t(); assert.deepEqual([x.tri, x.voice], [2, 'b4.mp3'], '2 + 2 = 4 counts too → stage 3, b4'); assert.match(x.cap, /dearest price/);
  assert.deepEqual(await page.$$eval('#mosa .mos-rv .pr', (d) => d.map((e) => e.textContent)), ['4', 'Secret', '2'], 'the reveal: ● 4 · ▲ Secret · ■ 2');
  await shot('mosa-try3');
  await page.click('#mosa #mos-rv0');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [2, 1, 'b7.mp3'], '● = hint b7'); assert.match(x.cap, /hidden/);
  await page.click('#mosa #mos-rv1');
  x = await t(); assert.deepEqual([x.tri, x.voice], [3, 'b6.mp3'], '▲ (the Secret one) → Ready!, b6'); assert.match(x.cap, /^Ready! ▸ Play/);
  assert.ok(await page.isVisible('#mosa-play'), '▸ Play');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'mosaic')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.deepEqual(await page.evaluate(() => [MOS._g(), localStorage.getItem('mosStats')]), [null, null], 'no game played, nothing saved');
  await page.click('#mosa-play');
  assert.ok(await page.isVisible('#mos-start') && !(await page.$('#mosa')), '▸ Play → the lobby');
  await page.click('#mos-start');
  const g = await page.evaluate(() => { const g = MOS._g(); return { r: g.r, hist: g.hist.length, choice: g.choice, bid: g.bid, purse: g.purse[0].length, demo: !!document.getElementById('mosa') }; });
  assert.deepEqual(g, { r: 0, hist: 0, choice: [-1, -1, -1, -1, -1, -1], bid: [null, null, null, null, null, null], purse: 10, demo: false }, 'a real game starts clean: no demo seat, coin or reveal left');
  await page.evaluate(() => MOS.K.close());

  // ---- the 2nd misses: the answer + Next ▸
  await toTry();
  await page.evaluate(() => { MOS.pick(1); MOS.lock(); MOS.coin(9); MOS.seal(); MOS.coin(0); MOS.seal(); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [1, 2, true], 'the 2nd miss on the coins shows the answer'); assert.match(x.cap, /^The answer: 3 \+ 1 = 4/);
  await page.waitForFunction(() => /Bid sealed · 4/.test((document.querySelector('#mosa #mos-msg') || {}).textContent || ''), null, { timeout: 4000 });
  await page.click('#mosa-tnext'); x = await t(); assert.equal(x.tri, 2, 'Next ▸ → the reveal');
  await page.evaluate(() => { MOS._demo.tap('rv', 2); MOS._demo.tap('rv', 0); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [2, 2, true], 'the 2nd miss on the reveal shows the answer'); assert.match(x.cap, /^The answer: ▲/);
  assert.ok(await hl('#mos-rv1'), '▲ glows');
  await page.click('#mosa-tnext'); assert.match((await t()).cap, /^Ready!/);
  await page.click('#mosa-skip');
  await page.evaluate(() => MOS.K.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- the fit: 320 px phone, 390 px, an iPad — the caption box and the screen never cover each other, nothing past the edge
  for (const [w, h, touch] of [[320, 640, true], [390, 844, true], [820, 1180, true]]) {
    const p = await mk({ width: w, height: h }, touch);
    for (const stage of [0, 1]) {
      await p.evaluate((stage) => { localStorage.removeItem('mosAnimSeen'); mosaicOpen(); MOSAnim.begin(); for (let k = 0; k < 8; k++) MOSAnim.next(); MOSAnim.tryIt(); if (stage) { MOS.pick(1); MOS.lock(); } }, stage);
      const r = await p.evaluate(() => {
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
        const bar = box('#mosa-bar'), a = box('#mosa .mos-shapes') || box('#mosa #mos-coins'), b = box('#mosa #mos-lock') || box('#mosa #mos-seal');
        const over = (x, y) => x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1;
        const wide = [...document.querySelectorAll('#mosa button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }).length;
        return { cover: !!(over(bar, a) || over(bar, b)), wide };
      });
      assert.deepEqual(r, { cover: false, wide: 0 }, w + ' px, try stage ' + (stage + 1) + ': no overlap, nothing past the edge');
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'mosa-fit-' + w + '-' + stage + '.png') });
      await p.evaluate(() => { MOSAnim.stop(true); MOS.K.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }
  await browser.close();
  console.log('mosaic-tutorial-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 9 steps a1…a9 each marking its place on the real screen (header + ⏱ · board + lines · seats lock · ● Lock · 3 + 1 = 4 · Sealed + paid note · reveal 4 / Secret / 2 · tiles to a hidden seat · history + the end), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules, ✕ for good, ❓ replays; Try it: ● b3 · ▲ b2 · 5 b5 · 2 + 2 b4 · ● b7 · ▲ b6, 2nd misses = the answer + Next ▸; no game_plays row, a real game starts clean; 320 / 390 / iPad fit' + (HAVE ? '; all 16 voice files present' : ' (voice files not added yet)'));
})().catch((e) => { console.error(e); process.exit(1); });
