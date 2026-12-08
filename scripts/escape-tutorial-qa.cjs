// V101.499 🔦 Half-Lit Room · the step tutorial (escape-anim.js, ESCAnim on game-tutor.js; owner-approved script 2026-12-09,
// docs/features/escape-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px and an iPad for the fit). Proves: the first
// open shows it PAUSED on step 1 (no voice, 3 s still, the clock stands at 10:00) on the real solo room with ▶ Start tutorial ·
// 📄 Rules · ✕; the tap plays a1 inside it; 10 steps, each with its voice a1…a10 and its caption (EN; TH + KR on hover), each marking
// the place it explains (the lock strip ⚖ 🔒 🚪 · ⏱ · YOUR SHELVES ◆ + ● = 10 · Pip's chips → "Read me your shelves" → Pip's real
// answer · BOTH HALVES · the wheels 4 6 → ✅ · ✗ −0:30 + the rest · 💡 ❗ Use a hint? · 🔑 🟥 6 + the next lock · 🚪 Pip's 🔑 + the
// plate → 2 6 → escaped); every Pip bubble = EscapeGen.pip over Pip's own share; each demo lock has one answer (EscapeGen.solve);
// ⏸ ▶ ⏭ ↺; the demo starts nothing (no game_plays row, escStats, escLast); 📄 Rules = the one-page tour and back; ✕ = for good
// (escAnimSeen); ❓ replays it; ▸ Try it: another chip = a true answer + hint b3, "Read me your shelves" → b2 · ◆ 5 ● 5 = hint b5,
// ◆ 3 ● 6 → b4 · the door 1 6 = hint b7, 6 1 → b6 "Ready!" ▸ Play; the 2nd misses show the answer + Next ▸; a real game starts clean
// afterwards; never over 🌐 Friends or a ?esc= link. ESCA_SHOTS=<dir> saves the 10 steps + the try stages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.ESCA_SHOTS || '';

const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('escape-anim.js') && at('escape-gen.js') < at('escape-anim.js') && at('escape.js') < at('escape-anim.js') && at('escape-online.js') < at('escape-anim.js'), 'game-tutor.js, escape-gen.js, escape.js, escape-online.js, then escape-anim.js');
const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const anim = fs.readFileSync(path.resolve('public/escape-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(anim.includes("'" + f + "'"), 'escape-anim.js uses the voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/escape-voice/' + f + '.mp3')));
const TH = /[฀-๿]/, KO = /[가-힯]/;

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const mk = async (vp, touch, query) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'escTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /escape-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /escape-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href + (query || ''), { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: ESCAnim._i(), wait: ESCAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('esca-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: ESCAnim._played().length }));
  const hl = (q) => page.$eval('#esca ' + q, (e) => e.classList.contains('esca-hl'));
  const txt = (q) => page.$eval('#esca ' + q, (e) => e.textContent.replace(/\s+/g, ' ').trim());
  const lis = () => page.$$eval('#esca #esc-clues li', (l) => l.map((x) => x.textContent));
  const strip = () => page.$$eval('#esca #esc-strip i', (n) => n.map((x) => x.textContent).join(' '));
  const pipSays = (chip) => page.evaluate((chip) => { const s = ESCAnim._st(); return EscapeGen.pip(s.ui.view, chip, {}).text; }, chip);   // what the generator itself says over Pip's share
  const inert = () => page.evaluate(() => [ESC.state().g, localStorage.getItem('escStats'), localStorage.getItem('escLast'), window.__logged.filter((g) => g === 'escape').length]);
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // ---- the demo rooms: EscapeGen's own lock shape, one answer each, each half alone not enough
  const rooms = await page.evaluate(() => ['A', 'B'].map((k) => ESCAnim._rooms[k]().map((l) => {
    const all = l.clues.map((_, i) => i), seat = (s) => l.clues.map((c, i) => (c.seat === s ? i : -1)).filter((i) => i >= 0);
    const full = EscapeGen.solve(l, all, 2);
    return { t: l.t, ans: l.answer, n: full.n, one: full.one, ok: EscapeGen.check(l, l.answer), me: EscapeGen.solve(l, seat(0), 2).n, pip: EscapeGen.solve(l, seat(1), 2).n, tok: l.token ? l.token.colour + l.token.digit + '@' + l.token.seat : null, plate: l.plateSeat };
  })));
  assert.deepEqual(rooms.map((r) => r.map((l) => [l.t, l.ans, l.tok])), [[['T2', '46', '🟥6@0'], ['T2', '62', '🟨2@1'], ['T8', '26', null]], [['T2', '36', '🟥6@0'], ['T2', '41', '🟨1@1'], ['T8', '61', null]]], 'A: ◆4 ●6 (🔑 🟥 6 yours) · 🟨 2 (Pip) · 🚪 26 — B: ◆3 ●6 · 🟨 1 · 🚪 61');
  for (const r of rooms.flat()) {
    assert.deepEqual([r.n, r.one, r.ok], [1, r.ans, true], r.t + ' ' + r.ans + ': one answer (EscapeGen.solve), EscapeGen.check');
    if (r.t === 'T2') assert.ok(r.me >= 2 && r.pip >= 2, r.ans + ': neither half alone is enough');
    if (r.t === 'T8') assert.equal(r.plate, 1, 'the plate is on Pip');
  }

  // ---- the first open: paused on step 1 on the real solo room
  await page.evaluate(() => escapeOpen());
  assert.ok(await page.isVisible('#esca') && await page.isVisible('#esca #esc-strip') && await page.isVisible('#esca #esc-clues') && await page.isVisible('#esca #esc-chips'), 'the first open = the tutorial on the real room');
  assert.equal(await strip(), '⚖ 🔒 🚪', 'the lock strip: ⚖ · 🔒 · 🚪');
  assert.equal(await txt('#esc-rd'), 'Lock 1/3');
  assert.ok(!(await page.isVisible('#esca #esc-help')), '❓ is hidden while it shows');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^One room, a few locks, opened in order/);
  const tip = await page.$eval('#esca-cap', (e) => e.title); assert.ok(TH.test(tip) && KO.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.isVisible('#esca-start') && await page.isVisible('#esca-rules') && await page.isVisible('#esca-skip'), '▶ Start tutorial · 📄 Rules · ✕');
  assert.equal(await txt('#esc-sec'), '⏱ 10:00', 'the room clock shows 10:00');
  assert.equal(await page.$eval('#esca #esc-bar', (e) => e.style.width), '100%', 'its bar full');
  const look = () => page.evaluate(() => JSON.stringify([ESCAnim._i(), ESCAnim._wait(), ESCAnim._played(), document.getElementById('esca').innerHTML.length, document.getElementById('esc-sec').textContent]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played, the clock stands still');
  await page.evaluate(() => { ESC.in.wheel(0, 1); ESC.in.go(); ESC.in.hint(); ESC.in.hintYes(); ESC.act.try('46'); ESC.act.hint(); ESC.pip.tap('all'); });
  assert.deepEqual(await inert(), [null, null, null, 0], 'the demo starts no game, writes no escStats / escLast, logs nothing');
  assert.equal(await page.evaluate(() => ESCAnim._i()), 0);
  await page.click('#esca-rules'); assert.ok(await page.isVisible('#esc-tour'), '📄 Rules = the one-page tour');
  assert.equal(await page.$$eval('#esc-tour .esc-rule', (r) => r.length), 5, 'the tour keeps its 5 lines');
  await page.click('#esc-tnext'); assert.ok(await page.isVisible('#esca-start'), 'its ▸ Start comes back to the tutorial, still waiting');
  await page.evaluate(() => localStorage.removeItem('escAnimSeen'));
  const tapped = await page.evaluate(() => { document.getElementById('esca-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), ESCAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');

  // ---- the 10 steps, one voice each, each marking its place on the real room
  const order = [];
  for (let k = 0; k < 10; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    const t = await page.$eval('#esca-cap', (e) => e.title); assert.ok(TH.test(t) && KO.test(t), 'step ' + (k + 1) + ': Thai + Korean on hover');
    if (k === 0) assert.ok(await hl('#esc-strip') && await hl('#esc-rd'), 'step 1 marks the lock strip + Lock 1/3');
    if (k === 1) { assert.ok(await hl('#esc-tm'), 'step 2 marks ⏱'); assert.equal(await txt('#esc-sec'), '⏱ 10:00'); }
    if (k === 2) {
      assert.ok(await hl('#esc-clues'), 'step 3 marks YOUR SHELVES');
      assert.deepEqual(await lis(), ['◆ + ● = 10'], 'my half: ◆ + ● = 10');
      assert.equal(await txt('#esc-say'), 'Ask me — I hold the other half.');
    }
    if (k === 3) {
      assert.ok(await hl('#esc-chips'), 'step 4 marks Pip\'s chips');
      assert.equal(await txt('#esc-c-all'), 'Read me your shelves', 'the real chip');
      await page.waitForTimeout(2700);
      assert.ok(await hl('#esc-c-all') && await hl('#esc-bub'), 'the teacher taps "Read me your shelves"');
      assert.equal(await txt('#esc-say'), await pipSays('all'), 'Pip answers what EscapeGen.pip says');
      assert.equal(await txt('#esc-say'), 'My shelves: ●● ⚖ ◆◆◆ (level)');
    }
    if (k === 4) {
      await page.waitForTimeout(4000);
      assert.deepEqual(await page.$$eval('#esca #esca-work li', (l) => l.map((x) => x.textContent)), ['●● ⚖ ◆◆◆ → 2● = 3◆', '◆ + ● = 10', '◆ 4 · ● 6 → 4 + 6 = 10 ✓ · 6 + 6 = 4 + 4 + 4 ✓'], 'BOTH HALVES, line by line');
      assert.ok(await hl('#esca-work') && await hl('#esc-clues') && await hl('#esc-bub'), 'step 5 marks both halves');
    }
    if (k === 5) {
      assert.ok(await hl('#esc-wheels'), 'step 6 marks the wheels');
      await page.waitForTimeout(4300);
      assert.deepEqual(await page.$$eval('#esca #esc-wheels .esc-k[id^=esc-v]', (n) => n.map((x) => x.lastChild.textContent)), ['4', '6'], 'the teacher turns ◆ 4 · ● 6');
      assert.equal(await txt('#esc-msg'), '✅ Lock 1 open', '▸ Try → ✅');
      assert.equal((await strip()).split(' ')[0], '✅');
    }
    if (k === 6) {
      assert.ok(await hl('#esc-try'), 'step 7 marks ▸ Try');
      await page.waitForTimeout(1500);
      assert.equal(await txt('#esc-msg'), '✗ Not yet · −0:30', 'a wrong try');
      assert.equal(await txt('#esc-sec'), '⏱ 9:30', '−0:30 off the clock');
      assert.ok(await hl('#esc-msg') && await hl('#esc-tm') && await page.$eval('#esca #esc-try', (b) => b.disabled), 'the input rests');
      assert.equal(await txt('#esc-wrong'), '✗ 1');
      await page.waitForTimeout(3200);
      assert.equal(await page.$eval('#esca #esc-up0', (b) => b.disabled), false, 'then it comes back');
    }
    if (k === 7) {
      assert.ok(await hl('#esc-hint'), 'step 8 marks 💡');
      assert.equal(await txt('#esc-hint'), '💡3');
      await page.waitForTimeout(1900);
      assert.ok(await hl('#esc-confirm'), '❗ Use a hint? −1:00');
      assert.match(await txt('#esc-confirm'), /^❗ Use a hint\? −1:00/);
    }
    if (k === 8) {
      assert.ok(await hl('#esc-tok') && await hl('#esc-strip'), 'step 9 marks 🔑 + the strip');
      assert.equal(await txt('#esc-tok'), '🔑 yours: 🟥 6');
      assert.equal(await strip(), '✅ ⚖ 🚪', 'the next lock lights');
      assert.equal(await txt('#esc-say'), 'Next lock. Ask me.');
      assert.deepEqual(await lis(), ['◆ + ● = 8'], 'the 2nd lock: its own shelves');
    }
    if (k === 9) {
      assert.equal(await strip(), '✅ ✅ 🚪', 'the door');
      assert.equal(await txt('#esc-rd'), 'Lock 3/3');
      assert.ok(await hl('#esc-bub'));
      await page.waitForTimeout(1300);
      assert.equal(await txt('#esc-c-tokens'), 'What are your 🔑?');
      assert.equal(await txt('#esc-say'), await pipSays('tokens'), 'Pip\'s 🔑 = EscapeGen.pip');
      assert.equal(await txt('#esc-say'), 'My 🔑: 🟨 2');
      await page.waitForTimeout(1400);
      assert.equal(await txt('#esc-c-plate'), 'Read me the plate');
      assert.equal(await txt('#esc-say'), await pipSays('plate'), 'the plate = EscapeGen.pip');
      assert.equal(await txt('#esc-say'), 'The plate: Order: 🟨 🟥');
      await page.waitForTimeout(2500);
      assert.equal(await txt('#esc-code'), '26', '2 6');
      assert.equal(await txt('#esc-msg'), '🚪✨ Escaped · You + 🤖 Pip', 'escaped');
      assert.ok(await hl('#esc-msg') && await hl('#esc-strip'));
      assert.ok(!(await page.$('#esca #esc-again')) && !(await page.$('#esca .esc-end')) && await page.isVisible('#esca-play') && await page.isVisible('#esca-try'), 'no end screen / Top 5: one ▸ Play + ▸ Try it');
    }
    await shot('esca-step' + (k + 1));
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, VOICES.slice(0, 10).map((x) => x + '.mp3'), 'the voices a1…a10 in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [9, null, 0.25], 'the last step waits; the music back to 0.25');
  assert.deepEqual(await inert(), [null, null, null, 0], 'after all 10 steps: still no game, stat or log');
  await page.click('#esca-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#esca-pause'); assert.deepEqual([(await v()).voice, await page.evaluate(() => ESCAnim._paused())], [null, true], '⏸');
  await page.click('#esca-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#esca-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  await page.click('#esca-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('escAnimSeen')), '1', '✕ writes escAnimSeen');
  assert.ok(await page.isVisible('#esc-start') && !(await page.$('#esca')), '✕ → the lobby');
  await page.evaluate(() => { ESC.K.close(); escapeOpen(); }); assert.ok(await page.isVisible('#esc-start') && !(await page.$('#esca')), 'the next open = the lobby');
  await page.click('#esc-help'); assert.ok(await page.isVisible('#esca-start'), '❓ replays it (paused)');
  await page.click('#esca-skip');

  // ---- ▸ Try it: real taps on the real room, nothing counted
  const toTry = () => page.evaluate(() => { escapeOpen(); ESC.K.lobby(); ESC.K.help(); ESCAnim.begin(); for (let k = 0; k < 9; k++) ESCAnim.next(); ESCAnim.tryIt(); });
  const t = () => page.evaluate(() => ({ tri: ESCAnim._try(), miss: ESCAnim._miss(), shown: ESCAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('esca-cap').textContent }));
  await page.evaluate(() => { window.__logged = []; }); await toTry();
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, 'b1.mp3'], 'Try it 1 says b1'); assert.match(x.cap, /start by asking 🤖 Pip/);
  assert.ok(await page.$eval('#esca', (e) => e.classList.contains('esca-try')), 'the try screen is live');
  assert.deepEqual(await lis(), ['◆ + ● = 9'], 'another room: ◆ + ● = 9');
  assert.equal(await txt('#esc-sec'), '⏱ 10:00', 'nothing timed');
  await shot('esca-try1');
  // another chip (with its pick panel): Pip answers truly, then the hint
  await page.click('#esca #esc-c-heavier');
  assert.ok(await page.isVisible('#esca #esc-pick'), 'a chip with choices opens its pick panel');
  for (const g of await page.$$eval('#esca #esc-pick .opts', (o) => o.map((x) => x.querySelector('button').id))) await page.click('#esca #' + g);
  await page.click('#esca #esc-ask');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b3.mp3'], 'another question = a true answer + hint b3'); assert.match(x.cap, /read its shelves/);
  assert.ok((await txt('#esc-say')).length > 3 && !/…/.test(await txt('#esc-say')), 'Pip answered it: ' + (await txt('#esc-say')));
  await page.click('#esca #esc-c-all');
  x = await t(); assert.deepEqual([x.tri, x.voice], [1, 'b2.mp3'], '"Read me your shelves" → stage 2, b2'); assert.match(x.cap, /turn the wheels/);
  assert.equal(await txt('#esc-say'), await pipSays('all'), 'Pip\'s half = EscapeGen.pip');
  assert.equal(await txt('#esc-say'), 'My shelves: ◆◆ ⚖ ● (level)');
  await shot('esca-try2');
  for (let n = 0; n < 5; n++) { await page.click('#esca #esc-up0'); await page.click('#esca #esc-up1'); }
  await page.click('#esca #esc-try');   // ◆ 5 ● 5
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [1, 1, 'b5.mp3'], '◆ 5 ● 5 = hint b5'); assert.match(x.cap, /◆◆ weighs as much as one ●/);
  assert.equal(await txt('#esc-msg'), '✗ Not yet'); assert.equal(await txt('#esc-sec'), '⏱ 10:00', 'no time taken in Try it');
  for (let n = 0; n < 2; n++) await page.click('#esca #esc-dn0');
  await page.click('#esca #esc-up1');
  await page.click('#esca #esc-try');   // ◆ 3 ● 6
  x = await t(); assert.deepEqual([x.tri, x.voice], [2, 'b4.mp3'], '◆ 3 ● 6 → stage 3, b4'); assert.match(x.cap, /^✅ 🔑 🟥 6 is yours/);
  assert.equal(await strip(), '✅ ✅ 🚪'); assert.equal(await txt('#esc-tok'), '🔑 yours: 🟥 6');
  await shot('esca-try3');
  await page.click('#esca #esc-c-tokens'); assert.equal(await txt('#esc-say'), 'My 🔑: 🟨 1');
  await page.click('#esca #esc-c-plate'); assert.equal(await txt('#esc-say'), 'The plate: Order: 🟥 🟨');
  assert.equal(await txt('#esc-say'), await pipSays('plate'));
  assert.equal((await t()).tri, 2, 'asking is free');
  await page.click('#esca #esc-key1'); await page.click('#esca #esc-key6'); await page.click('#esca #esc-try');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [2, 1, 'b7.mp3'], '1 6 = hint b7'); assert.match(x.cap, /plate/);
  assert.equal(await txt('#esc-code'), '··', 'the keypad clears');
  await page.click('#esca #esc-key6'); await page.click('#esca #esc-key1'); await page.click('#esca #esc-try');
  x = await t(); assert.deepEqual([x.tri, x.voice], [3, 'b6.mp3'], '6 1 → Ready!, b6'); assert.match(x.cap, /^🚪✨ Escaped! Ready/);
  assert.equal(await txt('#esc-msg'), '🚪✨ Escaped · You + 🤖 Pip');
  assert.ok(await page.isVisible('#esca-play'), '▸ Play');
  assert.deepEqual(await inert(), [null, null, null, 0], 'no GameLog (no game_plays row), no escStats / escLast during the whole tutorial');
  await page.click('#esca-play');
  assert.ok(await page.isVisible('#esc-start') && !(await page.$('#esca')), '▸ Play → the lobby');
  await page.click('#esc-start');
  const g = await page.evaluate(() => { const s = ESC.state(); return { at: s.ui.at, mine: s.ui.mine.length, open: s.ui.locks.filter((r) => r.open).length, x: s.ui.locks[0].x, hints: s.ui.hintsLeft, demo: !!document.getElementById('esca'), demoRoom: s.g.locks.some((l) => l.answer === '46' && l.clues[0].text === '◆ + ● = 10') }; });
  assert.deepEqual(g, { at: 0, mine: 0, open: 0, x: 0, hints: 3, demo: false, demoRoom: false }, 'a real game starts clean: no demo lock, 🔑 or ✗ left');
  await page.waitForTimeout(2200);
  assert.notEqual(await page.textContent('#esc-sec'), await page.evaluate(() => '⏱ ' + Math.floor(EscapeGen.LIMIT[ESC.state().ui.lv] / 60) + ':00'), 'its clock runs');
  await page.evaluate(() => ESC.K.close());

  // ---- the 2nd misses: the answer + Next ▸
  await toTry();
  await page.evaluate(() => { ESC.pip.tap('all'); ESC.in.wheel(0, 1); ESC.in.wheel(1, 1); ESC.in.go(); ESC.in.go(); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [1, 2, true], 'the 2nd miss on the wheels shows the answer'); assert.match(x.cap, /^The answer: ◆ 3 · ● 6/);
  await page.waitForFunction(() => /Lock 1 open/.test((document.querySelector('#esca #esc-msg') || {}).textContent || ''), null, { timeout: 4000 });
  assert.equal(await txt('#esc-v0'), '◆3'); assert.equal(await txt('#esc-v1'), '●6');
  await page.click('#esca-tnext'); x = await t(); assert.equal(x.tri, 2, 'Next ▸ → the door');
  await page.evaluate(() => { for (const d of '1616') ESC.in.key(d), (d === '6' && ESC.in.go()); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [2, 2, true], 'the 2nd miss on the door shows the answer'); assert.match(x.cap, /^The answer: 6 1/);
  assert.equal(await txt('#esc-code'), '61');
  await page.waitForFunction(() => /Escaped/.test((document.querySelector('#esca #esc-msg') || {}).textContent || ''), null, { timeout: 4000 });
  await page.click('#esca-tnext'); assert.match((await t()).cap, /^🚪✨ Escaped! Ready/);
  await page.click('#esca-skip');
  await page.evaluate(() => ESC.K.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- never over 🌐 Friends: the lobby switch, and a ?esc=<code> link
  {
    const p = await mk();
    await p.evaluate(() => { escapeOpen(); });
    assert.ok(await p.isVisible('#esca'), 'first open: the tutorial');
    await p.evaluate(() => ESC.K.online(1));
    assert.ok(!(await p.$('#esca')) && await p.evaluate(() => !ESCAnim.active()), '🌐 Friends ends it quietly');
    assert.equal(await p.evaluate(() => localStorage.getItem('escAnimSeen')), '1');
    await p.evaluate(() => { localStorage.removeItem('escAnimSeen'); ESC.K.close(); escapeOpen(); });
    assert.ok(!(await p.$('#esca')), 'while 🌐 Friends is chosen, no tutorial');
    await p.evaluate(() => ESC.K.help());
    assert.ok(!(await p.$('#esca')) && await p.isVisible('#esc-tour'), '❓ there = the one-page tour');
    assert.deepEqual(p.errors, []);
    await p.close();
    const q = await mk(null, true, '?esc=1234');
    await q.waitForTimeout(500);
    await q.evaluate(() => { if (!document.querySelector('#escModal') || document.getElementById('escModal').style.display === 'none') escapeOpen(); });
    assert.ok(!(await q.$('#esca')) && await q.evaluate(() => !localStorage.getItem('escAnimSeen') && !ESCAnim.active()), 'a ?esc= link: no tutorial (and it stays unseen)');
    await q.close();
  }

  // ---- the fit: 320 px phone, 390 px, an iPad — every control can be seen clear of the caption box, nothing past the edge
  for (const [w, h, touch] of [[320, 640, true], [390, 844, true], [820, 1180, true]]) {
    const p = await mk({ width: w, height: h }, touch);
    for (const stage of [-2, -1, 0, 1, 2]) {
      await p.evaluate((stage) => {
        localStorage.removeItem('escAnimSeen'); escapeOpen(); ESCAnim.begin();
        if (stage === -1) for (let k = 0; k < 9; k++) ESCAnim.next();
        if (stage >= 0) { for (let k = 0; k < 9; k++) ESCAnim.next(); ESCAnim.tryIt(); }
        if (stage >= 1) { ESC.pip.tap('all'); }
        if (stage >= 2) { ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(0, -1); ESC.in.wheel(1, -1); ESC.in.wheel(1, -1); ESC.in.wheel(1, -1); ESC.in.wheel(1, -1); ESC.in.go(); }
      }, stage);
      if (stage >= 2) assert.equal(await p.evaluate(() => ESCAnim._try()), 2, w + ' px: the door stage');
      const r = await p.evaluate(() => {
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
        const over = (x, y) => x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1;
        // the room scrolls under the sticky caption box: each control, scrolled up to the top, shows whole above it
        const cover = ['#esca #esc-wheels', '#esca #esc-try', '#esca #esc-chips', '#esca .esc-keys', '#esca #esc-msg'].some((q) => { const e = document.querySelector(q); if (!e) return false; e.scrollIntoView({ block: 'start' }); return over(box('#esca-bar'), box(q)); });
        const wide = [...document.querySelectorAll('#esca button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }).length;
        const chips = [...document.querySelectorAll('#esca .esc-chip')].map((c) => Math.round(c.getBoundingClientRect().top));
        return { cover, wide, rows: new Set(chips).size };
      });
      assert.deepEqual({ cover: r.cover, wide: r.wide }, { cover: false, wide: 0 }, w + ' px, ' + (stage < 0 ? 'step ' + (stage === -2 ? 1 : 10) : 'try stage ' + (stage + 1)) + ': no overlap, nothing past the edge');
      assert.ok(r.rows <= 2, w + ' px: Pip\'s chips in ≤ 2 rows (' + r.rows + ')');
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'esca-fit-' + w + '-' + stage + '.png') });
      await p.evaluate(() => { ESCAnim.stop(true); ESC.K.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }
  await browser.close();
  console.log('escape-tutorial-qa: OK — demo locks one answer each (EscapeGen.solve), first open paused (no voice 3 s, clock 10:00 still) with ▶ Start tutorial · 📄 Rules (the tour) · ✕, the tap plays a1, 10 steps a1…a10 each marking its place on the real room (strip · ⏱ · shelves · chips → Pip · both halves · wheels → ✅ · ✗ −0:30 · 💡 confirm · 🔑 🟥 6 · door 2 6), Pip = EscapeGen.pip, music ducked, ⏸ ▶ ⏭ ↺, demo inert, ✕ for good, ❓ replays; Try it: chip b3 · shelves b2 · 55 b5 · 36 b4 · 16 b7 · 61 b6, 2nd misses = the answer + Next ▸; no game_plays row, a real game starts clean; never over 🌐 Friends / ?esc=; 320 / 390 / iPad fit' + (HAVE ? '; all 17 voice files present' : ' (voice files not added yet)'));
})().catch((e) => { console.error(e); process.exit(1); });
