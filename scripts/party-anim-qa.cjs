// V101.469 🎪 Party Night · the step tutorial (party-anim.js, PTAnim on game-tutor.js; owner-approved script 2026-12-05,
// docs/features/party-night.md rule 24) on the REAL index.html, 390×844 touch phone. Proves: the first open shows it PAUSED on step 1
// (no voice, 3 s still) on the real screens with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside it; 8 steps, each with its
// voice a1…a8 (one ends → the next step) and its caption (EN; TH + KR on hover) while the real screens move as the script says (the
// seat row + dots ○○○○○ · 🎈 pump ×3, ✋ stop, a bot's 💥 turns his seat ✋ · the 🎈 result + 3·2·1 points · 🐑 the pick and the gates
// opening · ⏱ 3 s then ?.?? then ✋ · 🎯 types 32 → the 0–100 line with average 38 + target 30.40 · the ✓✓✓✓🔥 round-5 card ×2 · the
// podium); the voice files a1…a8 / b1…b3 are only REFERENCED (they are recorded separately — a missing mp3 must not break anything);
// the music ducks under a voice; ⏸ ▶ ⏭ ↺; the demo starts nothing (no night, no ptStats); 📄 Rules = the one-page tour and back;
// ✕ = for good (ptAnimSeen), the next open = the lobby; ❓ replays it; ▸ Try it (nothing counted or saved, no game_plays row):
// 🎈 a pop = hint b1 + a fresh balloon, the 2nd miss points at ✋, pump ≥ 2 then ✋ → 🐑 a time-out = hint b2, a gate tap → the gates
// open → 🎯 a time-out = hint b3, the 2nd = the teacher types 40 + Next ▸ / typing 32 → the 0–100 result line, then "พร้อมแล้ว!" ▸ Play.
// PTA_SHOTS=<dir> also saves the 8 steps + 3 try stages for the owner.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOTS = process.env.PTA_SHOTS || '';

const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('party-anim.js') && at('party.js') < at('party-anim.js'), 'game-tutor.js, then party.js, then party-anim.js');
assert.ok(/party-anim\.js\?v=V101\.508/.test(html) && /party\.js\?v=V101\.475/.test(html), 'party.js V101.475 (เกม not คืน, random order said) + party-anim.js V101.508');
{ const a8 = fs.readFileSync('public/party-anim.js', 'utf8').split(/\r?\n/).find((l) => /say: \['a8'\]/.test(l));   // V101.508 owner 2026-12-09: step 8 says bots only until the 🌐 room ships
  assert.ok(a8.includes('you + 🤖, 3–6 seats') && a8.includes('เล่นกับบอต รวม 3–6 ที่นั่ง') && a8.includes('나 + 🤖, 3–6석') && !/friend|เพื่อน/i.test(a8), 'step 8: bots, 3–6 seats — no friends room promised yet'); }
for (let i = 1; i <= 6; i++) assert.ok(fs.existsSync(path.resolve('public/party-voice/t' + i + '.mp3')), 't' + i + '.mp3 (the tour voices, untouched)');
const anim = fs.readFileSync(path.resolve('public/party-anim.js'), 'utf8');
for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8']) assert.ok(anim.includes("'" + f + "'"), 'party-anim.js references the voice ' + f + ' (party-voice/' + f + '.mp3, recorded separately)');
for (const f of ['b1', 'b2', 'b3']) assert.ok(anim.includes("'" + f + "'"), 'party-anim.js references the hint voice ' + f);

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const mk = async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen', 'snAnimSeen', 'ptTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      // a fake Audio: the a*/b* mp3 files do NOT exist yet — here every src "plays" until the test ends it, so nothing may depend on a real load
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /party-voice\/[ab]\d/.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /party-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: PTAnim._i(), wait: PTAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('pta-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: PTAnim._played().length }));
  const hl = (q) => page.$eval('#pta ' + q, (e) => e.classList.contains('pta-hl'));
  const shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

  // ---- the first open: paused on step 1, the real seat row + round dots
  await page.evaluate(() => partyOpen());
  assert.ok(await page.isVisible('#pta') && await page.isVisible('#pta #pt-strip') && await page.isVisible('#pta #pt-dots'), 'the first open = the tutorial on the real night screen');
  assert.deepEqual(await page.$$eval('#pta #pt-strip .nm', (n) => n.map((x) => x.textContent)), ['You', 'Fox', 'Owl', 'Cat'], 'the teacher + 3 bots');
  assert.equal(await page.$$eval('#pta #pt-dots i', (d) => d.map((x) => x.textContent).join('')), '●○○○🔥', 'the round dots');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^A game = 5 rounds of quick mini-games in a random order/);   // V101.475 owner: เกม not คืน + random order
  const tip = await page.$eval('#pta-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#pta', (e) => e.classList.contains('still')), 'waiting = still');
  assert.ok(await page.isVisible('#pta-start') && await page.isVisible('#pta-rules') && await page.isVisible('#pta-skip') && !(await page.$('#pta-pause')), '▶ Start tutorial · 📄 Rules · ✕');
  assert.equal(await page.textContent('#pta-start'), '▶ Start tutorial');
  assert.deepEqual(await page.evaluate(() => window.__bgm() && [window.__bgm().paused, window.__bgm().loop]), [false, true], 'the music starts on the open (the kit, unchanged)');
  const look = () => page.evaluate(() => JSON.stringify([PTAnim._i(), PTAnim._wait(), PTAnim._played(), document.getElementById('pt-body').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played');
  // the demo starts nothing and saves nothing
  await page.evaluate(() => { PT.pump(); PT.stop(); PT.gate(1); PT.key(5); PT.add(1); PT.go(); PT.skip(); });
  assert.deepEqual(await page.evaluate(() => [PT._g(), localStorage.getItem('ptStats'), PTAnim._i()]), [null, null, 0], 'the demo starts no night and writes no stat');
  // 📄 Rules while waiting → the one-page tour, its ▸ Start comes back, still waiting
  await page.click('#pta-rules'); assert.ok(await page.isVisible('#pt-tour'), '📄 Rules = the one-page tour (t1…t6)');
  assert.equal(await page.$$eval('#pt-tour .pt-rule', (r) => r.length), 6, 'the tour keeps its 6 lines');
  await page.click('#pt-tnext'); assert.ok(await page.isVisible('#pta-start'), 'the tour\'s ▸ Start comes back, still waiting');
  await page.evaluate(() => localStorage.removeItem('ptAnimSeen'));   // 📄 Rules marks it seen; this run still walks the whole demo
  // the tap plays a1 inside it
  const tapped = await page.evaluate(() => { document.getElementById('pta-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), PTAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');
  assert.equal(await page.textContent('#pta-who'), '🎓 Coach');

  // ---- the 8 steps, one voice each, the screens moving as the script says
  const order = [];
  for (let k = 0; k < 8; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    assert.ok(/[฀-๿]/.test(await page.$eval('#pta-cap', (e) => e.title)), 'step ' + (k + 1) + ': Thai on hover');
    if (k === 0) assert.ok(await hl('#pt-strip') && await hl('#pt-dots'), 'step 1 marks the seat row + dots');
    if (k === 1) {
      await page.waitForTimeout(4300);
      assert.equal(await page.textContent('#pta #pt-size'), '3', 'the teacher pumped 3×');
      assert.equal(await page.textContent('#pta #pt-line'), '✋ Kept size 3', 'and stopped');
      assert.equal(await page.$eval('#pta #pt-others', (e) => (e.textContent.match(/✋/g) || []).length), 1, 'one bot done — his 💥 turned his seat ✋');
      assert.ok(await page.$eval('#pta #pt-pump', (b) => b.disabled), 'the demo\'s buttons are off');
    }
    if (k === 2) {
      assert.ok(await hl('#pt-res'), 'step 3 marks the round result');
      const res = await page.textContent('#pta #pt-res');
      assert.ok(/🥇/.test(res) && /💥 0/.test(res) && /\+3/.test(res) && /\+2/.test(res) && /\+1/.test(res), 'the 🎈 result: 💥 0 last, points 3·2·1');
    }
    if (k === 3) {
      assert.ok(await hl('#pt-gates'), 'step 4 marks the gates');
      await page.waitForTimeout(2300);
      assert.equal(await page.$$eval('#pta #pt-gates .who', (w) => w.length), 3, 'the gates open: who went where');
      assert.match(await page.textContent('#pta #pt-line'), /You got 🌿 3/, 'and the 🌿 she got');
      await page.waitForTimeout(1900);
      assert.match(await page.textContent('#pta #pt-pick'), /^Pick 2\/3/, 'then pick 2 of 3');
    }
    if (k === 4) {
      await page.waitForTimeout(1600); assert.equal(await page.textContent('#pta #pt-clk'), '1.47', 'the clock runs');
      await page.waitForTimeout(1500); assert.equal(await page.textContent('#pta #pt-clk'), '?.??', 'then hides (3 s)');
      await page.waitForTimeout(1200); assert.equal(await page.textContent('#pta #pt-line'), '✋ Stopped · your time shows at the result', 'the teacher stops');
    }
    if (k === 5) {
      await page.waitForTimeout(1800); assert.equal(await page.textContent('#pta #pt-num'), '32', 'the teacher types 32 on the pad');
      await page.waitForTimeout(1200);
      assert.ok(await page.isVisible('#pta #pt-nl'), 'then the 0–100 result line');
      assert.match(await page.textContent('#pta .pt-head small'), /^Average 38 · 🎯 target 30\.40/, 'with the average + 🎯 target');
    }
    if (k === 6) {
      assert.equal(await page.$$eval('#pta #pt-dots i', (d) => d.map((x) => x.textContent).join('')), '✓✓✓✓🔥', 'the dots ✓✓✓✓🔥');
      assert.match(await page.textContent('#pta #pt-card'), /🔥 ×2 · the last round counts double/, 'the round-5 card says ×2');
    }
    if (k === 7) {
      assert.ok(await page.isVisible('#pta #pt-pod'), 'the podium 🥇🥈🥉');
      assert.match(await page.textContent('#pta #pt-final'), /🏆 You win the game/);
      assert.ok(await page.isVisible('#pta-play') && await page.isVisible('#pta-try'), 'the last step: ▸ Play + ▸ Try it');
    }
    await shot('pta-step' + (k + 1));
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'].map((x) => x + '.mp3'), 'the voices a1…a8 in order (referenced only — none exists yet)');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [7, null, 0.25], 'the last step waits; the music back to 0.25');
  // ⏸ ▶ ⏭ ↺
  await page.click('#pta-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#pta-pause'); s = await v(); assert.deepEqual([s.voice, await page.evaluate(() => PTAnim._paused())], [null, true], '⏸');
  await page.click('#pta-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#pta-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  // 📄 Rules mid-run and back
  await page.click('#pta-rules'); assert.ok(await page.isVisible('#pt-tour') && !(await v()).voice, '📄 Rules: the tour, the voice stops');
  await page.click('#pt-tnext'); assert.ok(await page.isVisible('#pta'), '▸ Start there comes back to the tutorial');
  // ✕: for good
  await page.click('#pta-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('ptAnimSeen')), '1', '✕ writes ptAnimSeen');
  assert.ok(await page.isVisible('#pt-start') && !(await page.$('#pta')), '✕ → the lobby');
  await page.evaluate(() => { PT.K.close(); partyOpen(); }); assert.ok(await page.isVisible('#pt-start') && !(await page.$('#pta')), 'the next open = the lobby');
  // ❓ replays it (outside a night)
  await page.click('#pt-help'); assert.ok(await page.isVisible('#pta-start'), '❓ replays it (paused)');
  await page.click('#pta-skip');

  // ---- ▸ Try it: the player's own 🎈 → 🐑 → 🎯, real moves, nothing counted
  await page.evaluate(() => { window.__logged = []; PT.K.help(); PTAnim.begin(); for (let k = 0; k < 7; k++) PTAnim.next(); PTAnim._tryMs({ gate: 1200, pad: 1200 }); });
  await page.click('#pta-try');
  const t = () => page.evaluate(() => ({ tri: PTAnim._try(), miss: PTAnim._miss(), shown: PTAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('pta-cap').textContent }));
  let x = await t(); assert.deepEqual([x.tri, x.voice], [0, null], 'Try it 1: 🎈, no voice of its own'); assert.match(x.cap, /pump at least 2 times/);
  assert.ok(await page.$eval('#pta', (e) => e.classList.contains('pta-try')), 'the try screen is live');
  await shot('pta-try1');
  // a pop = hint b1 (the caption shows although b1.mp3 does not exist), then a fresh balloon
  await page.evaluate(() => { PTAnim._st().g.rounds[0].pop = 3; });
  for (let i = 0; i < 3; i++) await page.click('#pta #pt-pump');
  x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b1.mp3'], 'the pop = miss 1, hint voice b1 referenced'); assert.match(x.cap, /It popped — size 0/);
  assert.ok(await page.isVisible('#pta #pt-pop'), 'the 💥 shows');
  await page.waitForFunction(() => document.querySelector('#pta #pt-bal'), null, { timeout: 4000 });   // a fresh balloon comes back for the retry
  await page.evaluate(() => { PTAnim._st().g.rounds[0].pop = 20; });
  // ✋ before 2 pumps = the 2nd miss: the teacher points at the ✋ button
  await page.click('#pta #pt-pump'); await page.click('#pta #pt-stop');
  x = await t(); assert.deepEqual([x.tri, x.miss], [0, 2], '✋ too early = the 2nd miss');
  assert.ok(await hl('#pt-stop'), 'the teacher points at ✋');
  await page.click('#pta #pt-pump'); await page.click('#pta #pt-stop');
  x = await t(); assert.equal(x.tri, 1, 'pump ≥ 2 then ✋ → stage 2 🐑'); assert.match(x.cap, /Tap any gate/);
  await shot('pta-try2');
  // 🐑 the time runs out = hint b2
  await page.waitForTimeout(1500); x = await t();
  assert.deepEqual([x.tri, x.miss, x.voice], [1, 1, 'b2.mp3'], 'the time-out = hint b2'); assert.match(x.cap, /Out of time/);
  // a gate tap, then the gates open
  await page.click('#pta #pt-g1');
  await page.waitForTimeout(950);
  assert.ok(await page.evaluate(() => PTAnim._st().ui.reveal), 'the gates open');
  assert.equal(await page.$$eval('#pta #pt-gates .who', (w) => w.length), 3, 'who went where');
  await page.waitForFunction(() => PTAnim._try() === 2, null, { timeout: 4000 });
  x = await t(); assert.match(x.cap, /Type a number 0–100/, 'stage 3 🎯');
  assert.ok(await hl('#pt-pad'), 'the pad is marked');
  await shot('pta-try3');
  // 🎯 typing 32 → the 0–100 result line
  await page.click('#pta #pt-k3'); await page.click('#pta #pt-k2');
  assert.equal(await page.textContent('#pta #pt-num'), '32', 'the pad types on the real screen');
  await page.waitForFunction(() => document.querySelector('#pta #pt-nl'), null, { timeout: 4000 });
  assert.ok(await page.$('#pta #pt-nl .pt-nl-t') && await page.$('#pta #pt-nl .pt-nl-a'), 'the 0–100 line with the average + 🎯 target');
  await page.waitForFunction(() => PTAnim._try() === 3, null, { timeout: 5000 });
  x = await t(); assert.match(x.cap, /^พร้อมแล้ว!/, 'the end: พร้อมแล้ว!');
  assert.ok(await page.isVisible('#pta-play'), '▸ Play');
  await page.click('#pta-play'); assert.ok(await page.isVisible('#pt-start') && !(await page.$('#pta')), '▸ Play → the lobby');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'party')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.deepEqual(await page.evaluate(() => [PT._g(), localStorage.getItem('ptStats')]), [null, null], 'no night played, nothing saved');

  // ---- the 2nd 🎯 time-out: the teacher types 40 + Next ▸
  await page.evaluate(() => { PT.K.help(); PTAnim.begin(); for (let k = 0; k < 7; k++) PTAnim.next(); PTAnim.tryIt();
    PTAnim._st().g.rounds[0].pop = 20; PT.pump(); PT.pump(); PT.stop(); PT.gate(0); });
  await page.waitForFunction(() => PTAnim._try() === 2, null, { timeout: 6000 });
  await page.waitForTimeout(1500); x = await t(); assert.deepEqual([x.miss, x.voice], [1, 'b3.mp3'], '🎯 time-out 1 = hint b3');
  await page.waitForTimeout(1500); x = await t();
  assert.deepEqual([x.miss, x.shown], [2, true], 'the 2nd time-out shows the answer'); assert.match(x.cap, /teacher types 40/);
  assert.equal(await page.textContent('#pta #pt-num'), '40', 'the teacher typed 40');
  await page.waitForFunction(() => document.querySelector('#pta #pt-nl'), null, { timeout: 4000 });
  assert.ok(await page.isVisible('#pta-tnext'), 'Next ▸');
  await page.click('#pta-tnext'); assert.match((await t()).cap, /^พร้อมแล้ว!/);
  await page.click('#pta-skip'); assert.ok(await page.isVisible('#pt-start'), '✕ skips the try');
  await page.evaluate(() => PT.K.close());
  assert.deepEqual(page.errors, []);
  await browser.close();
  console.log('party-anim-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 8 steps a1…a8 in order on the real screens (seat row + dots, 🎈 pump ×3 + ✋ + a bot 💥, result 3·2·1, 🐑 gates opening, ⏱ 3 s → ?.?? → ✋, 🎯 32 → the 0–100 line avg 38 target 30.40, ✓✓✓✓🔥 card ×2, podium), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules = the 6-line tour and back, ✕ = ptAnimSeen, ❓ replays, Try it: 🎈 pop = b1 + fresh balloon + 2nd miss points at ✋, 🐑 time-out = b2 then the gates open, 🎯 time-out = b3 / 2nd = the teacher types 40 + Next ▸ / typing 32 → the result line, พร้อมแล้ว! ▸ Play, no GameLog, nothing saved; the a/b mp3s are referenced only, never required to load');
})().catch((e) => { console.error(e); process.exit(1); });
