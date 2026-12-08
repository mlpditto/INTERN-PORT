// V101.485 🎲 House Rule · the step tutorial (house-anim.js, HRAnim on game-tutor.js; owner-approved script 2026-12-08,
// V101.492 (docs/features/house-rule.md rules 26, 29, 30): the end screen (step 9 and Try it done) has ONE Play — ↻ Play again, no Coach
// ▸ Play, the last caption 'Ready! ↻ Play again = a real game'; ⬅ Players ends the tutorial to the lobby, ↻ Play again into a real game
// (the 💡 panel open there); colours carry their shape (🔴● 🔵◆) in the turn line and captions.
// docs/features/house-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px and an iPad for the fit). Proves: the first
// open shows it PAUSED on step 1 (no voice, 3 s still) on the real table with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside
// it; 9 steps, each with its voice a1…a9 and its caption (EN; TH + KR on hover), each marking the place it explains on the real table
// (seats bar · the row · the last ✓ card · hand + ⏱ + ▶ Play · 🔴6 joins the row ✓ · Fox's 🔵4 ✗ under it + Fox draws 1 · 💡 Rules (8) ·
// Owl's wrong 💡 crossed out + ❤ −1 · the win by naming the rule, then by an empty hand); the music ducks; ⏸ ▶ ⏭ ↺; the demo starts
// nothing; 📄 Rules = the one-page tour and back; ✕ = for good (hrAnimSeen); ❓ replays it; ▸ Try it (nothing counted or saved, no
// game_plays row): a wrong card = ✗ + draw + hint b3, a 🔴 card = ✓ → b2 + b4 → 💡 Rules opens → b5 → a wrong guess = crossed out,
// ❤ −1, hint b7 → the right one = 🏆 → b6 "พร้อมแล้ว!" ▸ Play; the 2nd wrong guess shows the answer + Next ▸.
// HRA_SHOTS=<dir> saves the 9 steps + the try stages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.HRA_SHOTS || '';

const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('house-anim.js') && at('house.js') < at('house-anim.js'), 'game-tutor.js, then house.js, then house-anim.js');
for (let i = 1; i <= 5; i++) assert.ok(fs.existsSync(path.resolve('public/house-voice/t' + i + '.mp3')), 't' + i + '.mp3 (the tour voices, untouched)');
const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const anim = fs.readFileSync(path.resolve('public/house-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(anim.includes("'" + f + "'"), 'house-anim.js uses the voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/house-voice/' + f + '.mp3')));

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const mk = async (vp, touch) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'hrTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /house-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /house-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: HRAnim._i(), wait: HRAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('hra-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: HRAnim._played().length }));
  const hl = (q) => page.$eval('#hra ' + q, (e) => e.classList.contains('hra-hl'));
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // ---- the first open: paused on step 1 on the real table
  await page.evaluate(() => houseOpen());
  assert.ok(await page.isVisible('#hra') && await page.isVisible('#hra #hr-seats') && await page.isVisible('#hra #hr-row'), 'the first open = the tutorial on the real table');
  assert.deepEqual(await page.$$eval('#hra #hr-seats .hr-seat', (n) => n.map((x) => x.textContent.replace(/\s+/g, ' ').trim().split(' ')[0])).then((a) => a.length), 4, 'you + 3 bots');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^The players: 🃏 cards in hand · ❤ guesses left · ⏳ whose turn/);
  const tip = await page.$eval('#hra-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.isVisible('#hra-start') && await page.isVisible('#hra-rules') && await page.isVisible('#hra-skip'), '▶ Start tutorial · 📄 Rules · ✕');
  const look = () => page.evaluate(() => JSON.stringify([HRAnim._i(), HRAnim._wait(), HRAnim._played(), document.getElementById('hra').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played');
  await page.evaluate(() => { HR.sel(0); HR.play(); HR.guess(1); HR.pick(1); HR.confirm(); HR.fold(); });
  assert.deepEqual(await page.evaluate(() => [HR._g(), localStorage.getItem('hrStats'), HRAnim._i()]), [null, null, 0], 'the demo starts no game and writes no stat');
  await page.click('#hra-rules'); assert.ok(await page.isVisible('#hr-tour'), '📄 Rules = the one-page tour');
  assert.equal(await page.$$eval('#hr-tour .hr-rule', (r) => r.length), 5, 'the tour keeps its 5 lines');
  await page.click('#hr-tnext'); assert.ok(await page.isVisible('#hra-start'), 'the tour\'s ▸ Start comes back, still waiting');
  await page.evaluate(() => localStorage.removeItem('hrAnimSeen'));
  const tapped = await page.evaluate(() => { document.getElementById('hra-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), HRAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');

  // ---- the 9 steps, one voice each, each marking its place on the real table
  const order = [];
  const plays = () => page.$$eval('#hrModal button', (b) => b.filter((x) => /\bPlay\b/.test(x.textContent) && x.offsetParent).map((x) => x.id));   // V101.492 every visible Play button
  const lastCard = () => page.$eval('#hra .hr-col.last > .hr-cd', (e) => e.getAttribute('aria-label'));
  for (let k = 0; k < 9; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    assert.ok(/[฀-๿]/.test(await page.$eval('#hra-cap', (e) => e.title)), 'step ' + (k + 1) + ': Thai on hover');
    if (k === 0) assert.ok(await hl('#hr-seats'), 'step 1 marks the seats bar');
    if (k === 1) { assert.ok(await hl('.hr-rowbox'), 'step 2 marks the row'); assert.equal(await page.$$eval('#hra .hr-col', (c) => c.length), 1, 'one card: the starter'); }
    if (k === 2) { assert.ok(await hl('.hr-col.last'), 'step 3 marks the last ✓ card'); assert.equal(await lastCard(), 'red 1'); }
    if (k === 3) {
      assert.ok(await hl('#hr-hand') && await hl('.hr-mine'), 'step 4 marks the hand + ⏱');
      await page.waitForTimeout(1600);
      assert.match(await page.textContent('#hra #hr-play'), /^▶ Play 🔴●6$/, 'a card lifts and ▶ Play shows it');
      assert.ok(await hl('#hr-play'), 'and ▶ Play is marked');
    }
    if (k === 4) { await page.waitForTimeout(1600); assert.equal(await lastCard(), 'red 6', '🔴6 joins the end of the row ✓'); assert.ok(await hl('.hr-col.last'), 'the new last card is marked'); }
    if (k === 5) {
      await page.waitForTimeout(1600);
      assert.equal(await page.$$eval('#hra .hr-x .hr-cd', (c) => c.map((x) => x.getAttribute('aria-label')).join()), 'blue 4', 'Fox\'s 🔵4 goes ✗ under the row');
      assert.match(await page.textContent('#hra #hr-line'), /^Fox played 🔵◆4 ✗ and drew 1$/);   // V101.492 rule 29: the shape after the colour
      assert.ok(await hl('.hr-x'), 'the ✗ card is marked');
    }
    if (k === 6) { assert.ok(await hl('#hr-fold') && await hl('#hr-rules'), 'step 7 marks 💡 Rules (8)'); assert.equal(await page.$$eval('#hra #hr-rules > *', (r) => r.length), 8, '8 rules'); }
    if (k === 7) {
      await page.waitForTimeout(1800);
      assert.ok(await page.$eval('#hra #hr-r0', (e) => e.classList.contains('out')), 'Owl\'s wrong guess is crossed out for everyone');
      assert.match(await page.textContent('#hra #hr-line'), /^Owl guessed “Number 5 or more” ✗ · ❤ −1$/);
      assert.ok(await hl('#hr-r0'), 'the crossed-out rule is marked');
    }
    if (k === 8) {
      await page.waitForTimeout(1800);
      assert.match(await page.textContent('#hra #hr-final'), /🏆 You win.*💡 named the rule/, 'naming the rule wins at once');
      await page.waitForTimeout(3200);
      assert.match(await page.textContent('#hra #hr-final'), /🃏 emptied the hand/, 'an empty hand wins too');
      // V101.492 rule 30 (house-rule.md): on the end screen the Coach has no ▸ Play — the end screen's ↻ Play again is the one Play
      assert.ok(!(await page.$('#hra-play')) && await page.isVisible('#hra-try'), 'rule 30: the last step on the end screen: ▸ Try it, no Coach ▸ Play');
      assert.deepEqual(await plays(), ['hr-again'], 'rule 30: one Play on the end screen');
    }
    await shot('hra-step' + (k + 1));
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, VOICES.slice(0, 9).map((x) => x + '.mp3'), 'the voices a1…a9 in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [8, null, 0.25], 'the last step waits; the music back to 0.25');
  await page.click('#hra-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#hra-pause'); assert.deepEqual([(await v()).voice, await page.evaluate(() => HRAnim._paused())], [null, true], '⏸');
  await page.click('#hra-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#hra-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  await page.click('#hra-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('hrAnimSeen')), '1', '✕ writes hrAnimSeen');
  assert.ok(await page.isVisible('#hr-start') && !(await page.$('#hra')), '✕ → the lobby');
  await page.evaluate(() => { HR.K.close(); houseOpen(); }); assert.ok(await page.isVisible('#hr-start') && !(await page.$('#hra')), 'the next open = the lobby');
  await page.click('#hr-help'); assert.ok(await page.isVisible('#hra-start'), '❓ replays it (paused)');
  await page.click('#hra-skip');

  // ---- ▸ Try it: real moves on the real table, nothing counted
  const toTry = () => page.evaluate(() => { HR.K.help(); HRAnim.begin(); for (let k = 0; k < 8; k++) HRAnim.next(); HRAnim.tryIt(); });
  const t = () => page.evaluate(() => ({ tri: HRAnim._try(), miss: HRAnim._miss(), shown: HRAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('hra-cap').textContent }));
  await page.evaluate(() => { window.__logged = []; }); await toTry();
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, 'b1.mp3'], 'Try it 1 says b1'); assert.match(x.cap, /tap a card that should fit/);
  assert.ok(await page.$eval('#hra', (e) => e.classList.contains('hra-try')), 'the try screen is live');
  await shot('hra-try1');
  const xs = () => page.$$eval('#hra .hr-x .hr-cd', (c) => c.length);
  const x0 = await xs();
  await page.click('#hra #hr-c0'); await page.click('#hra #hr-play');   // 🟡4: not the same colour
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b3.mp3'], 'a wrong card = hint b3'); assert.match(x.cap, /look at the colours/);
  assert.equal(await xs(), x0 + 1, 'it went ✗ under the row'); assert.equal(await page.$$eval('#hra #hr-hand .hr-cd', (c) => c.length), 7, 'and drew 1 (still 7 cards)');
  await page.click('#hra #hr-c0'); await page.click('#hra #hr-play');   // 🔴7 now first
  x = await t(); assert.deepEqual([x.tri, x.voice], [1, 'b2.mp3'], 'a 🔴 card fits → stage 2, b2 first'); assert.equal(await lastCard(), 'red 7');
  await page.evaluate(() => window.__end()); x = await t(); assert.equal(x.voice, 'b4.mp3', 'then b4 (open the list)');
  assert.ok(await hl('#hr-fold'), '💡 Rules is marked');
  await shot('hra-try2');
  await page.click('#hra #hr-fold');
  x = await t(); assert.deepEqual([x.tri, x.voice], [2, 'b5.mp3'], 'the list opens → stage 3, b5');
  await page.click('#hra #hr-guess'); await page.click('#hra #hr-r0'); await page.click('#hra #hr-confirm');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [2, 1, 'b7.mp3'], 'a wrong guess = hint b7'); assert.match(x.cap, /what do all the cards in the row share/);
  assert.ok(await page.$eval('#hra #hr-r0', (e) => e.classList.contains('out') && e.disabled), 'that rule is crossed out');
  await shot('hra-try3');
  await page.click('#hra #hr-r1'); await page.click('#hra #hr-confirm');
  x = await t(); assert.deepEqual([x.tri, x.voice], [3, 'b6.mp3'], 'the right rule → Ready!, b6'); assert.match(x.cap, /^Ready! ↻ Play again = a real game$/, 'rule 30: the caption points at ↻ Play again');
  assert.ok(!/▸ Play/.test(x.cap) && !/▸ Play/.test(await page.getAttribute('#hra-cap', 'title')), 'rule 30: no "พร้อมแล้ว! ▸ Play" prompt');
  assert.match(await page.textContent('#hra #hr-final'), /💡 named the rule/, 'the win shows');
  assert.deepEqual(await plays(), ['hr-again'], 'rule 30: one Play on the Try-it end screen');
  await page.click('#hra #hr-games'); assert.ok(await page.isVisible('#hr-start') && !(await page.$('#hra')), 'rule 30: ⬅ Players → the lobby, the tutorial over');
  assert.equal(await page.evaluate(() => localStorage.getItem('hrAnimSeen')), '1', 'rule 30: ⬅ Players writes hrAnimSeen');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'house')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.deepEqual(await page.evaluate(() => [HR._g(), localStorage.getItem('hrStats')]), [null, null], 'no game played, nothing saved');

  // ---- the 2nd wrong guess: the answer + Next ▸
  await toTry();
  await page.evaluate(() => { HR.sel(1); HR.play(); HR.fold(); HR.guess(1); HR.pick(0); HR.confirm(); HR.pick(2); HR.confirm(); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [2, 2, true], 'the 2nd wrong guess shows the answer'); assert.match(x.cap, /^The answer: “The same colour as the last”.*🔴●/);   // V101.492 rule 29
  await page.waitForFunction(() => document.querySelector('#hra #hr-final'), null, { timeout: 4000 });
  assert.ok(await page.isVisible('#hra-tnext'), 'Next ▸');
  await page.click('#hra-tnext'); assert.match((await t()).cap, /^Ready! ↻ Play again/);
  assert.deepEqual(await plays(), ['hr-again'], 'rule 30: one Play after the answer too');
  await page.click('#hra #hr-again');   // V101.492 rule 30: ↻ Play again ends the tutorial and starts a real game
  assert.ok(await page.evaluate(() => !!HR._g() && !HR._g().over && !document.getElementById('hra') && !HRAnim.active()), 'rule 30: ↻ Play again → a real game');
  assert.equal(await page.$$eval('#hr-rules .hr-rl', (r) => r.length), 8, 'rule 26: the real game opens the 💡 panel');
  await page.evaluate(() => HR.K.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- the fit: 320 px phone, 390 px, an iPad — the caption box and the table never cover each other, nothing past the edge
  for (const [w, h, touch] of [[320, 640, true], [390, 844, true], [820, 1180, true]]) {
    const p = await mk({ width: w, height: h }, touch);
    await p.evaluate(() => { localStorage.removeItem('hrAnimSeen'); houseOpen(); HRAnim.begin(); for (let k = 0; k < 8; k++) HRAnim.next(); HRAnim.tryIt(); });
    const r = await p.evaluate(() => {
      const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
      const bar = box('#hra-bar'), acts = box('#hra .hr-acts'), hand = box('#hra #hr-hand');
      const over = (a, b) => a && b && a.t < b.b - 1 && b.t < a.b - 1 && a.l < b.r - 1 && b.l < a.r - 1;
      const wide = [...document.querySelectorAll('#hra button, #hra .hr-cd')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).length;
      return { cover: over(bar, acts) || over(bar, hand), wide };
    });
    assert.deepEqual(r, { cover: false, wide: 0 }, w + ' px: no overlap, nothing past the edge');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'hra-fit-' + w + '.png') });
    assert.deepEqual(p.errors, []);
    await p.close();
  }
  await browser.close();
  console.log('house-tutorial-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 9 steps a1…a9 each marking its place on the real table (seats · row · last ✓ · hand + ⏱ + ▶ Play · 🔴6 ✓ · Fox ✗ + draw · 💡 Rules (8) · Owl crossed out · win by 💡 then by an empty hand), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules, ✕ for good, ❓ replays; Try it: wrong card b3 · 🔴 ✓ b2 + b4 · list b5 · wrong guess b7 · right b6, 2nd miss = the answer + Next ▸; no game_plays row; 320 / 390 / iPad fit' + (HAVE ? '; all 16 voice files present' : ' (voice files not added yet)'));
})().catch((e) => { console.error(e); process.exit(1); });
