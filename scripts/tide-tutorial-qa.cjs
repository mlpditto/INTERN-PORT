// V101.495 ⛵ Tide Vault · the step tutorial (tide-anim.js, TVAnim on game-tutor.js; owner-approved script 2026-12-08,
// docs/features/tide-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px and an iPad for the fit). Proves: the first
// open shows it PAUSED on step 1 (no voice, 3 s still) on the real screen with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1
// inside it; 9 steps, each with its voice a1…a9 and its caption (EN; TH + KR on hover), each marking the place it explains (header +
// ⏱ · chambers + Chamber 1 + floor · 🌊 bar + bag · the seats lock one by one (⏳ → ✅, never the pick) · 🤿 → Surge +2 · 🌊 3 · Fox ⚓
// alone +8 with 🐚 · 🫧 → +4 halved +2 · 🌊 8 · ⚓ +16 then 🌊 11 FLOODED! Owl −10 · Cat −10 · the Dive log, then the end picture
// You 38 · Fox 38 — I win on fewer floods); the music ducks; the clock stands still; ⏸ ▶ ⏭ ↺; the demo starts nothing; 📄 Rules =
// the rules page and back; ✕ = for good (tvAnimSeen); ❓ replays it; ▸ Try it (nothing counted or saved, no game_plays row):
// Depth 2 ⚓ = hint b3, 🤿 → ▸ Next → b2 · Depth 4 🤿 / ⚓ = hint b5, 🫧 → b4 · Depth 5 🤿 = hint b7, ⚓ → b6 "Ready!" ▸ Play;
// the 2nd miss shows the answer + Next ▸; after ✕ / ▸ Play no demo pouch, 🫧 use or dive result is left in the real game.
// TIDA_SHOTS=<dir> saves the 9 steps + the try stages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.TIDA_SHOTS || '';

const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('tide-anim.js') && at('tide.js') < at('tide-anim.js') && at('tide-rules.js') < at('tide-anim.js'), 'game-tutor.js, tide-rules.js, tide.js, then tide-anim.js');
const VOICES = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
const anim = fs.readFileSync(path.resolve('public/tide-anim.js'), 'utf8');
for (const f of VOICES) assert.ok(anim.includes("'" + f + "'"), 'tide-anim.js uses the voice ' + f);
const HAVE = VOICES.every((f) => fs.existsSync(path.resolve('public/tide-voice/' + f + '.mp3')));

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const mk = async (vp, touch) => {
    const page = await browser.newPage({ viewport: vp || { width: 390, height: 844 }, isMobile: touch !== false, hasTouch: touch !== false });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'tvTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }), initializeApp: () => {}, apps: [1] };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /tide-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /tide-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: TVAnim._i(), wait: TVAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('tida-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: TVAnim._played().length }));
  const hl = (q) => page.$eval('#tida ' + q, (e) => e.classList.contains('tida-hl'));
  const txt = (q) => page.$eval('#tida ' + q, (e) => e.textContent.replace(/\s+/g, ' ').trim());
  const seatStates = () => page.$$eval('#tida #tv-seats .tv-seat', (n) => n.map((x) => x.querySelector('.st').textContent));
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // ---- the first open: paused on step 1 on the real screen
  await page.evaluate(() => tideOpen());
  assert.ok(await page.isVisible('#tida') && await page.isVisible('#tida #tv-seats') && await page.isVisible('#tida .tv-picks'), 'the first open = the tutorial on the real screen');
  assert.equal(await page.$$eval('#tida #tv-seats .tv-seat', (n) => n.length), 4, '4 seats: You + Fox · Owl · Cat');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^4 dives · 6 chambers each/);
  const tip = await page.$eval('#tida-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.isVisible('#tida-start') && await page.isVisible('#tida-rules') && await page.isVisible('#tida-skip'), '▶ Start tutorial · 📄 Rules · ✕');
  assert.ok(!(await page.isVisible('#tida #tv-help')), '❓ hidden inside the tutorial');
  const look = () => page.evaluate(() => JSON.stringify([TVAnim._i(), TVAnim._wait(), TVAnim._played(), document.getElementById('tida').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played (the clock stands still)');
  await page.evaluate(() => { TV.pick('push'); TV.next(); TV.panel('log'); });
  assert.deepEqual(await page.evaluate(() => [TV._g(), localStorage.getItem('tvStats'), TVAnim._i(), TVAnim._st().g.pick[0]]), [null, null, 0, null], 'the demo starts no game, writes no stat, and the buttons do nothing');
  await page.click('#tida-rules'); assert.ok(await page.isVisible('#tv-rulelist'), '📄 Rules = the rules page');
  assert.equal(await page.$$eval('#tv-rulelist li', (r) => r.length), 6, 'the rules page keeps its 6 lines');
  await page.click('#tv-rback'); assert.ok(await page.isVisible('#tida-start'), 'its Back comes back to the tutorial, still waiting');
  await page.evaluate(() => localStorage.removeItem('tvAnimSeen'));
  const tapped = await page.evaluate(() => { document.getElementById('tida-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), TVAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.ok(s.vol < 0.25, 'the music ducks under the voice (' + s.vol + ')');

  // ---- the 9 steps, one voice each, each marking its place on the real screen
  const order = [];
  for (let k = 0; k < 9; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    assert.ok(/[฀-๿]/.test(await page.$eval('#tida-cap', (e) => e.title)), 'step ' + (k + 1) + ': Thai on hover');
    if (k === 0) {
      assert.ok(await hl('.tv-head') && await hl('#tv-tm'), 'step 1 marks the header + ⏱');
      assert.match(await txt('.tv-head'), /^Dive 1 of 4 · Depth 2 ?Choose/, '"Dive 1 of 4 · Depth 2 · Choose"');
    }
    if (k === 1) {
      assert.ok(await hl('#tv-ch') && await hl('#tv-start') && await hl('#tv-floorv'), 'step 2 marks the chambers, Chamber 1 and the floor');
      assert.deepEqual(await page.$$eval('#tida #tv-ch b', (b) => b.map((x) => x.textContent).join(' ')), '6 8 10 12 16 20', 'D1–D6 · 6 8 10 12 16 20');
      assert.match(await txt('#tv-start'), /^Chamber 1: \+1 🦪 each · 2 to the floor · surge \+1/, '"Chamber 1: +1 🦪 each · 2 to the floor"');
      assert.equal(await txt('#tv-floorv'), 'Floor 🦪 2', 'Floor 🦪 2');
    }
    if (k === 2) {
      assert.ok(await hl('#tv-tide') && await hl('#tv-bag'), 'step 3 marks the 🌊 bar + the Tide Bag');
      assert.equal(await txt('#tv-tidev'), '1', '🌊 1/10');
      assert.deepEqual(await page.$$eval('#tida .tv-tok', (t) => t.map((x) => x.textContent + (x.classList.contains('used') ? '×' : ''))), ['+1×', '+1', '+2', '+2', '+3', '+3', '+4', '🌀'], '8 tokens, the drawn +1 crossed');
    }
    if (k === 3) {
      assert.ok(await hl('#tv-seats'), 'step 4 marks the seats');
      const a = await seatStates(); await page.waitForTimeout(2800); const b = await seatStates();
      assert.ok(a.filter((x) => x === '✅').length < b.filter((x) => x === '✅').length, 'the bots lock one by one: ' + a + ' → ' + b);
      assert.deepEqual(b, ['⏳', '✅', '✅', '✅'], '… only ⏳ / ✅, never the pick (rule 11)');
    }
    if (k === 4) {
      assert.ok(await hl('#tv-push'), 'step 5 marks 🤿 Push');
      await page.waitForTimeout(1700); assert.equal(await txt('#tv-msg'), 'You chose 🤿 Push · waiting…', 'the teacher taps 🤿 → "You chose 🤿 Push · waiting…"');
      await page.waitForTimeout(2000);
      assert.match(await txt('#tv-rsurge'), /^Surge \+2 · 🌊 3\/10$/, 'the reveal: Surge +2 · 🌊 3/10');
      assert.match(await txt('#tv-rsplit'), /^Chamber 2: \+2 🦪 each/, 'Chamber 2: +2 🦪 each');
    }
    if (k === 5) {
      await page.waitForTimeout(1500);
      assert.ok(await hl('#tv-ranchor') && await hl('#tv-seat1'), 'step 6 marks Fox ⚓ in the reveal');
      assert.match(await txt('#tv-ranchor'), /⚓ Fox anchored ?Fox \+8 · floor 2 each · 🐚 lone bonus \+3/, '"⚓ Fox anchored · Fox +8 · floor 2 each · 🐚 lone bonus +3"');
      assert.match(await txt('#tv-rsurge'), /🌊 6\/10/, '→ 🌊 6');
    }
    if (k === 6) {
      assert.ok(await hl('#tv-vent'), 'step 7 marks 🫧 Vent');
      await page.waitForTimeout(3700);
      assert.match(await txt('#tv-rvent'), /^🫧 You vented/, '"🫧 You vented"');
      assert.match(await txt('#tv-rsurge'), /^Surge \+4 → halved \+2 · 🌊 8\/10$/, 'Surge +4 → halved +2 · 🌊 8/10');
      assert.ok(!(await txt('#tv-seat0 .pc')).includes('🫧') && /🎒 12/.test(await txt('#tv-seat0 .pc')), 'my 🫧 gone from my seat · 🎒 12');
    }
    if (k === 7) {
      assert.ok(await hl('#tv-anchor'), 'step 8 marks ⚓ Anchor');
      await page.waitForTimeout(3900);
      assert.ok(await hl('#tv-ranchor') && await hl('#tv-rflood'), '… then ⚓ + FLOODED! in the reveal');
      assert.match(await txt('#tv-ranchor'), /You \+16 · floor 1 each · 🐚 lone bonus \+3/, 'You +16 · 🐚');
      assert.match(await txt('#tv-rsurge'), /^Surge \+3 · 🌊 11\/10$/, 'Surge +3 · 🌊 11/10');
      assert.match(await txt('#tv-rflood'), /^🌊 FLOODED! ?Owl −10 · Cat −10/, '🌊 FLOODED! Owl −10 · Cat −10');
      assert.match(await txt('#tv-rdive'), /You \+16 · Fox \+8 · Owl 💥0 · Cat 💥0/, 'Dive 1: You +16 · Fox +8 · Owl 💥0 · Cat 💥0');
    }
    if (k === 8) {
      assert.ok(await hl('#tv-log'), 'step 9 marks the Dive log');
      assert.deepEqual(await page.$$eval('#tida #tv-log tbody tr', (r) => r.map((x) => x.children[1].textContent)), ['+16', '+8', '💥0', '💥0'], 'D1 +16 · +8 · 💥 · 💥');
      await page.waitForTimeout(5200);
      assert.match(await txt('#tv-final'), /^🏆 You win ?🏦 38 pearls banked · \+16 · \+7 · \+9 · \+6/, 'then the end picture: 🏆 You win · 38 = +16 +7 +9 +6');
      assert.deepEqual(await page.$$eval('#tida #tv-places tbody tr', (r) => r.map((x) => [...x.children].slice(0, 4).map((c) => c.textContent).join(' '))), ['1 You 38 0', '2 Fox 38 1', '3 Owl 22 1', '4 Cat 15 2'], 'You 38 · Fox 38 (💥 1) — fewer floods wins · Owl 22 · Cat 15');
      assert.ok(await hl('#tv-final') && await hl('#tv-places'), 'the result + the places marked');
      assert.ok(!(await page.$('#tida #tv-again')) && await page.isVisible('#tida-play') && await page.isVisible('#tida-try'), 'one ▸ Play (the Coach\'s) + ▸ Try it');
    }
    await shot('tida-step' + (k + 1));
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, VOICES.slice(0, 9).map((x) => x + '.mp3'), 'the voices a1…a9 in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [8, null, 0.25], 'the last step waits; the music back to 0.25');
  await page.click('#tida-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#tida-pause'); assert.deepEqual([(await v()).voice, await page.evaluate(() => TVAnim._paused())], [null, true], '⏸');
  await page.click('#tida-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#tida-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  await page.click('#tida-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('tvAnimSeen')), '1', '✕ writes tvAnimSeen');
  assert.ok(await page.isVisible('#tv-start') && !(await page.$('#tida')), '✕ → the lobby');
  await page.evaluate(() => { TV.K.close(); tideOpen(); }); assert.ok(await page.isVisible('#tv-start') && !(await page.$('#tida')), 'the next open = the lobby');
  await page.click('#tv-help'); assert.ok(await page.isVisible('#tida-start'), '❓ replays it (paused)');
  await page.click('#tida-skip');

  // ---- ▸ Try it: real moves on the real screen, nothing counted
  const toTry = () => page.evaluate(() => { tideOpen(); TV.K.lobby(); TV.K.help(); TVAnim.begin(); for (let k = 0; k < 8; k++) TVAnim.next(); TVAnim.tryIt(); });
  const t = () => page.evaluate(() => ({ tri: TVAnim._try(), miss: TVAnim._miss(), shown: TVAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('tida-cap').textContent }));
  await page.evaluate(() => { window.__logged = []; }); await toTry();
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, 'b1.mp3'], 'Try it 1 says b1'); assert.match(x.cap, /🌊 1/);
  assert.ok(await page.$eval('#tida', (e) => e.classList.contains('tida-try')), 'the try screen is live');
  assert.match(await txt('.tv-head'), /Depth 2/, 'stage 1 = Depth 2'); assert.equal(await txt('#tv-tidev'), '1', '🌊 1');
  assert.equal(await txt('#tv-left'), '7 tokens left', 'bag left: +1 +2 +2 +3 +3 +4 🌀');
  await shot('tida-try1');
  await page.click('#tida #tv-anchor');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b3.mp3'], '⚓ = hint b3'); assert.match(x.cap, /no token left can make the Tide 10/);
  assert.ok(await page.isEnabled('#tida #tv-push'), 'nothing picked: try again');
  await page.click('#tida #tv-push');
  assert.match(await txt('#tv-rsurge'), /🌊 3\/10/, '🤿 → the reveal, 🌊 3'); x = await t(); assert.equal(x.tri, 0, 'still stage 1 until ▸ Next');
  await page.click('#tida #tv-next');
  x = await t(); assert.deepEqual([x.tri, x.voice], [1, 'b2.mp3'], '▸ Next → stage 2, b2'); assert.match(x.cap, /^🌊 6/);
  assert.match(await txt('.tv-head'), /Depth 4/, 'stage 2 = Depth 4 (Depth 3 played as in the demo)'); assert.equal(await txt('#tv-tidev'), '6', '🌊 6');
  await shot('tida-try2');
  await page.click('#tida #tv-push');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [1, 1, 'b5.mp3'], '🤿 = hint b5'); assert.match(x.cap, /\+4 would make the Tide exactly 10/);
  await page.click('#tida #tv-vent');
  assert.match(await txt('#tv-rsurge'), /halved \+2 · 🌊 8\/10/, '🫧 → +4 halved +2 · 🌊 8');
  await page.click('#tida #tv-next');
  x = await t(); assert.deepEqual([x.tri, x.voice], [2, 'b4.mp3'], 'stage 3, b4'); assert.match(x.cap, /^🌊 8/);
  assert.ok(!(await page.isEnabled('#tida #tv-vent')), '🫧 used (greyed)');
  assert.match(await txt('#tv-anchor'), /bank 🎒 12/, '🎒 12');
  await shot('tida-try3');
  await page.click('#tida #tv-push');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [2, 1, 'b7.mp3'], '🤿 = hint b7'); assert.match(x.cap, /3 of the 4 tokens/);
  await page.click('#tida #tv-anchor');
  assert.match(await txt('#tv-rflood'), /FLOODED!/, '⚓ → +16, then Owl / Cat flood');
  await page.click('#tida #tv-next');
  x = await t(); assert.deepEqual([x.tri, x.voice], [3, 'b6.mp3'], '▸ Next → Ready!, b6'); assert.match(x.cap, /^Ready! ▸ Play/);
  assert.ok(await page.isVisible('#tida-play') && !(await page.isVisible('#tida #tv-next')), '▸ Play (the game\'s ▸ Next hidden)');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'tide')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.deepEqual(await page.evaluate(() => [TV._g(), localStorage.getItem('tvStats')]), [null, null], 'no game played, nothing saved');
  await page.click('#tida-play');
  assert.ok(await page.isVisible('#tv-start') && !(await page.$('#tida')), '▸ Play → the lobby');
  await page.click('#tv-start');
  const g = await page.evaluate(() => { const g = TV._g(); return { d: g.d, depth: g.depth, banked: g.banked, vent: g.vent, res: g.res.map((r) => r.length), demo: !!document.getElementById('tida') }; });
  assert.deepEqual(g, { d: 1, depth: 1, banked: [0, 0, 0, 0], vent: [1, 1, 1, 1], res: [0, 0, 0, 0], demo: false }, 'a real game starts clean: my 🫧 1, no demo pouch or dive result left');
  await page.evaluate(() => TV.K.close());

  // ---- the 2nd misses: the answer + Next ▸
  await toTry();
  await page.evaluate(() => { TV.pick('vent'); TV.pick('anchor'); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [0, 2, true], 'the 2nd miss on stage 1 shows the answer'); assert.match(x.cap, /^The answer: 🤿 Push/);
  assert.match(await txt('#tv-rsurge'), /🌊 3\/10/, '🤿 is tapped for you'); assert.ok(!(await page.isVisible('#tida #tv-next')), 'the Coach\'s Next ▸ leads on');
  await page.click('#tida-tnext'); x = await t(); assert.equal(x.tri, 1, 'Next ▸ → stage 2');
  await page.evaluate(() => { TV.pick('anchor'); TV.pick('push'); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [1, 2, true], '⚓ counts as wrong too; the 2nd miss shows 🫧'); assert.match(x.cap, /^The answer: 🫧 Vent/);
  assert.match(await txt('#tv-rsurge'), /🌊 8\/10/, '🫧 tapped for you');
  await page.click('#tida-tnext'); x = await t(); assert.equal(x.tri, 2, 'Next ▸ → stage 3');
  await page.evaluate(() => { TV.pick('push'); TV.pick('push'); });
  x = await t(); assert.deepEqual([x.tri, x.miss, x.shown], [2, 2, true], 'the 2nd miss on stage 3 shows the answer'); assert.match(x.cap, /^The answer: ⚓ Anchor/);
  assert.ok(await hl('#tv-anchor'), '⚓ glows');
  await page.click('#tida-tnext'); assert.match((await t()).cap, /^Ready!/);
  assert.match(await txt('#tv-rflood'), /FLOODED!/, 'the anchor step played for you');
  await page.click('#tida-skip');
  await page.evaluate(() => TV.K.close());
  assert.deepEqual(page.errors, []);
  await page.close();

  // ---- the fit: 320 px phone, 390 px, an iPad — the caption box and the screen never cover each other, nothing past the edge
  for (const [w, h, touch] of [[320, 640, true], [390, 844, true], [820, 1180, true]]) {
    const p = await mk({ width: w, height: h }, touch);
    for (const stage of [0, 1]) {
      await p.evaluate((stage) => { localStorage.removeItem('tvAnimSeen'); tideOpen(); TVAnim.begin(); for (let k = 0; k < 8; k++) TVAnim.next(); TVAnim.tryIt(); if (stage) TV.pick('push'); }, stage);
      const r = await p.evaluate(() => {
        const box = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
        const bar = box('#tida-bar'), a = box('#tida .tv-picks') || box('#tida #tv-rv'), b = box('#tida #tv-next') || box('#tida #tv-seats');
        const over = (x, y) => x && y && x.t < y.b - 1 && y.t < x.b - 1 && x.l < y.r - 1 && y.l < x.r - 1;
        const wide = [...document.querySelectorAll('#tida button')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }).length;
        return { cover: !!(over(bar, a) || over(bar, b)), wide };
      });
      assert.deepEqual(r, { cover: false, wide: 0 }, w + ' px, try stage ' + (stage + 1) + ': no overlap, nothing past the edge');
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'tida-fit-' + w + '-' + stage + '.png') });
      await p.evaluate(() => { TVAnim.stop(true); TV.K.close(); });
    }
    assert.deepEqual(p.errors, []);
    await p.close();
  }
  await browser.close();
  console.log('tide-tutorial-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 9 steps a1…a9 each marking its place on the real screen (header + ⏱ · chambers + floor · 🌊 + bag · seats lock ⏳ → ✅ · 🤿 → 🌊 3 · Fox ⚓ +8 🐚 · 🫧 halved → 🌊 8 · ⚓ +16 then FLOODED! · Dive log + the end You 38 = Fox 38, fewer floods), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules, ✕ for good, ❓ replays; Try it: ⚓ b3 · 🤿 b2 · 🤿 b5 · 🫧 b4 · 🤿 b7 · ⚓ b6, 2nd misses = the answer + Next ▸; no game_plays row, a real game starts clean; 320 / 390 / iPad fit' + (HAVE ? '; all 16 voice files present' : ' (voice files not added yet)'));
})().catch((e) => { console.error(e); process.exit(1); });
