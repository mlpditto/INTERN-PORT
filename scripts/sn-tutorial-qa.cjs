// V101.465 🔢 Secret number · the step tutorial (secret-anim.js on game-tutor.js; script approved by the owner 2026-12-05,
// docs/features/secret-tutorial.md) on the REAL index.html, 390×844 touch phone (+ 320 px). Proves: the first open shows it PAUSED on
// step 1 (no voice, 3 s still) on the real board with ▶ Start tutorial · 📄 Rules · ✕; the tap plays a1 inside it; 7 steps, each with its
// voice a1…a7 (one ends → the next step) and its caption (EN; TH + KR on hover) while the real screens move as the script says (the
// 1–100 board + 🎫 · the help rail · the teacher asks > 50 ?, 🤖 ✓ and 1–50 are crossed out · the Even? chip asked once ✗ · a wrong tap
// flashes ✗ and 🎫 +1 · the end screen 🎫 4 + 🏅 · 🤖 │ 🌐); the music ducks under a voice; ⏸ ▶ ⏭ ↺; the demo's chips / board / rails
// start nothing and change no setting (and no snBest is written); 📄 Rules = the old one-page tour and back; ✕ = for good (snAnimSeen),
// the next open = the lobby; ❓ replays it; ▸ Try it: a real random secret, every answer from the game's own table — ask > 50 ? (a wrong
// chip = hint b2, the 2nd miss points at the > __? chip), any question (Already asked / bad numbers neutral), the app answers 2–3 more
// until 2–3 numbers are left, then the guess (wrong = hint b4 and really 🎫 +1; the 2nd wrong = the number + Next ▸), Ready! ▸ Play;
// no GameLog (no game_plays row), nothing saved; a ?sn= invite link skips it; reduced motion = still and waits too; 320 px: nothing
// sideways, the bar's buttons inside.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'b1', 'b2', 'b3', 'b4', 't1', 't2', 't3', 't4', 't5']) assert.ok(fs.statSync(path.resolve('public/secret-voice/' + f + '.mp3')).size > 10000, 'secret-voice/' + f + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
const at = (f) => html.indexOf('<script src="' + f + '?v=V');
assert.ok(at('game-tutor.js') > 0 && at('game-tutor.js') < at('secret-anim.js') && at('secret.js') < at('secret-anim.js'), 'game-tutor.js, then secret.js, then secret-anim.js');

(async () => {
  const browser = await chromium.launch();
  const mk = async (o = {}) => {
    const page = await browser.newPage({ viewport: o.vp || { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen', 'snTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /secret-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /secret-bgm/.test(a.src));
      window.__logged = []; let gl; Object.defineProperty(window, 'GameLog', { configurable: true, get: () => gl, set: (v) => { gl = v && Object.assign({}, v, { see: (game, x) => { window.__logged.push(game); return v.see(game, x); } }); } });
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk();
  const v = () => page.evaluate(() => ({ i: SNAnim._i(), wait: SNAnim._wait(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: (document.getElementById('sna-cap') || {}).textContent, vol: (window.__bgm() || {}).volume, played: SNAnim._played().length }));
  const hl = (q) => page.$eval('#sna ' + q, (e) => e.classList.contains('sna-hl'));
  const fits = (pg) => pg.evaluate(() => { const m = document.querySelector('#snModal .modal-content'), b = document.getElementById('sna-bar').getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && m.scrollWidth <= m.clientWidth + 1 && [...document.querySelectorAll('#sna-bar button')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && x.scrollWidth <= x.clientWidth + 1; }); });
  // the numbers still possible, by the game's own question table (what the board shows)
  const live = () => page.evaluate(() => { const g = SNAnim._st().g, out = [];
    for (let n = 1; n <= 100; n++) { let ok = g.wrong.indexOf(n) < 0; for (const L of g.log) { const Q = SN._qs.find((q) => q[0] === L.id); if (!!Q[3](n, L.a, L.b) !== L.ans) ok = false; } if (ok) out.push(n); } return out; });

  // ---- the first open: paused on step 1, the real board
  await page.evaluate(() => secretOpen());
  assert.ok(await page.isVisible('#sna') && await page.isVisible('#sna #sn-grid'), 'the first open = the tutorial on the real board');
  assert.equal(await page.$$eval('#sna #sn-grid button', (b) => b.length), 100, 'the 1–100 board');
  let s = await v(); assert.deepEqual([s.i, s.wait, s.voice, s.played], [0, true, null, 0], 'paused on step 1, no voice');
  assert.match(s.cap, /^The bot keeps a secret number 1–100/);
  const tip = await page.$eval('#sna-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#sna', (e) => e.classList.contains('still')), 'waiting = still');
  assert.ok(await page.isVisible('#sna-start') && await page.isVisible('#sna-rules') && await page.isVisible('#sna-skip') && !(await page.$('#sna-pause')), '▶ Start tutorial · 📄 Rules · ✕');
  assert.equal(await page.textContent('#sna-start'), '▶ Start tutorial');
  const b = await page.$eval('#sna-start', (e) => e.getBoundingClientRect()); assert.ok(b.height >= 48 && b.width >= 200, 'a big button');
  assert.deepEqual(await page.evaluate(() => window.__bgm() && [window.__bgm().paused, window.__bgm().loop]), [false, true], 'the music starts on the open (no change)');
  const look = () => page.evaluate(() => JSON.stringify([SNAnim._i(), SNAnim._wait(), SNAnim._played(), window.__auds.filter((a) => /secret-voice\//.test(a.src)).length, document.getElementById('sn-body').innerHTML.length]));
  const before = await look(); await page.waitForTimeout(3000); assert.equal(await look(), before, '3 s later: the same, nothing played');
  // 📄 Rules while waiting → the one-page tour, back still waiting
  await page.click('#sna-rules'); assert.ok(await page.isVisible('#sn-tour'), '📄 Rules = the one-page tour');
  await page.click('#sn-tour [aria-label="Close the tour"]'); assert.ok(await page.isVisible('#sna-start'), 'its ✕ comes back, still waiting');
  // the tap plays a1 inside it
  const tapped = await page.evaluate(() => { document.getElementById('sna-start').click(); return [((window.__voice() || {}).src || '').replace(/^.*\//, ''), SNAnim._wait()]; });
  assert.deepEqual(tapped, ['a1.mp3', false], 'the tap plays a1 inside it');
  s = await v(); assert.equal(s.vol, 0.08, 'the music ducks under the voice');
  assert.ok(await hl('#sn-grid') && await hl('#sn-used'), 'step 1 marks the board and 🎫');
  assert.equal(await page.textContent('#sna-who'), '🎓 Coach');
  // the demo's buttons start nothing and change no setting
  await page.evaluate(() => { SN.start(); SN.help(3); SN.mode(1); SN.lobby(); SN.more(); SN.guessBox(); });
  assert.deepEqual(await page.evaluate(() => [SN._g(), localStorage.getItem('snBest_h1'), SNAnim._i()]), [null, null, 0], 'the demo starts no game and changes no setting');

  // ---- the 7 steps, one voice each, the screens moving as the script says
  const order = [];
  for (let k = 0; k < 7; k++) {
    s = await v(); assert.equal(s.i, k, 'step ' + (k + 1)); order.push(s.voice);
    if (k === 1) { assert.ok(await page.isVisible('#sna #sn-start'), 'step 2: the real lobby'); assert.ok(await hl('[aria-label="Help"]'), 'the help rail marked'); }
    if (k === 2) {
      assert.equal(await page.evaluate(() => SNAnim._st().g.log.length), 0, 'step 3 starts unasked');
      await page.waitForTimeout(1200); assert.ok(await page.isVisible('#sna #sn-a'), 'the teacher picked > __? (the number box shows)');
      await page.waitForTimeout(2100);
      assert.deepEqual(await page.evaluate(() => { const g = SNAnim._st().g; return [g.log.length, g.log[0].txt, g.log[0].ans]; }), [1, '> 50?', true], 'asked > 50 ? → 🤖 ✓ (the game\'s own answer)');
      assert.ok(await page.$eval('#sna [data-n="13"]', (e) => e.classList.contains('out')) && !(await page.$eval('#sna [data-n="67"]', (e) => e.classList.contains('out'))), '1–50 crossed out');
      assert.equal(await page.textContent('#sna #sn-used'), '🎫 1');
    }
    if (k === 3) {
      assert.ok(await hl('.sn-chips'), 'step 4: the chips'); await page.waitForTimeout(1700);
      assert.ok(await page.$eval('#sna [data-q="even"]', (e) => e.disabled && e.classList.contains('done') && /✗/.test(e.textContent)), 'Even? asked once: ✗ and off');
    }
    if (k === 4) {
      await page.waitForTimeout(1600);
      assert.match(await page.textContent('#sna #sn-toast'), /✗ Not 71 · 🎫 \+1/, 'step 5: the wrong guess');
      assert.ok(await page.$eval('#sna [data-n="71"]', (e) => e.disabled && e.classList.contains('bad')), 'the cell is marked');
      assert.equal(await page.textContent('#sna #sn-used'), '🎫 3');
    }
    if (k === 5) {
      assert.equal(await page.textContent('#sna #sn-final'), '🎯 67', 'step 6: the end screen');
      assert.match(await page.textContent('#sna #sn-best'), /🏅 New best · 4 🎫/); assert.match(await page.textContent('#sna #sn-stats'), /^4🎫 used1wrong/);
      assert.equal(await page.evaluate(() => localStorage.getItem('snBest_h1')), null, 'no best written by the demo');
    }
    if (k === 6) {
      assert.ok(await hl('[aria-label="Mode"]'), 'step 7: 🤖 │ 🌐');
      assert.ok(await page.isVisible('#sna-play') && await page.isVisible('#sna-try'), 'the last step: ▸ Play + ▸ Try it');
    }
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
  }
  assert.deepEqual(order, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order');
  s = await v(); assert.deepEqual([s.i, s.voice, s.vol], [6, null, 0.25], 'the last step waits; the music back to 0.25');
  // ⏸ ▶ ⏭ ↺
  await page.click('#sna-again'); s = await v(); assert.deepEqual([s.i, s.voice], [0, 'a1.mp3'], '↺ from the top');
  await page.click('#sna-pause'); s = await v(); assert.deepEqual([s.voice, await page.evaluate(() => SNAnim._paused())], [null, true], '⏸');
  await page.click('#sna-pause'); assert.equal((await v()).voice, 'a1.mp3', '▶');
  await page.click('#sna-next'); assert.deepEqual([(await v()).i, (await v()).voice], [1, 'a2.mp3'], '⏭');
  // 📄 Rules and back
  await page.click('#sna-rules'); assert.ok(await page.isVisible('#sn-tour') && !(await v()).voice, '📄 Rules: the tour, the voice stops');
  await page.click('#sn-tnext'); assert.ok(await page.isVisible('#sna'), '▸ Start there comes back to the tutorial');
  // ✕: for good
  await page.click('#sna-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('snAnimSeen')), '1');
  assert.ok(await page.isVisible('#sn-start') && !(await page.$('#sna')), '✕ → the lobby');
  await page.evaluate(() => { SN.close(); secretOpen(); }); assert.ok(await page.isVisible('#sn-start') && !(await page.$('#sna')), 'the next open = the lobby');
  // ❓ replays it
  await page.click('#sn-help'); assert.ok(await page.isVisible('#sna-start'), '❓ replays it (paused)');
  await page.click('#sna-skip'); await page.evaluate(() => SN.close());

  // ---- ▸ Try it: a real secret, the game's own answers
  await page.evaluate(() => { window.__logged = []; secretOpen(); SN.howTo(); SNAnim.begin(); for (let k = 0; k < 6; k++) SNAnim.next(); });
  await page.click('#sna-try');
  await page.evaluate(() => { SNAnim._st().g.n = 67; });   // the secret is Math.random's; pinned here for the walk below
  const t = () => page.evaluate(() => ({ tri: SNAnim._try(), miss: SNAnim._miss(), shown: SNAnim._shown(), voice: ((window.__voice() || {}).src || '').replace(/^.*\//, '') || null, cap: document.getElementById('sna-cap').textContent, logs: SNAnim._st().g.log.length, used: (document.getElementById('sn-used') || {}).textContent }));
  let x = await t(); assert.deepEqual([x.tri, x.voice, x.logs], [0, 'b1.mp3', 0], 'Try it 1: ask > 50 ?, voice b1'); assert.match(x.cap, /no score/);
  // a wrong chip = the hint b2; the 2nd miss points at the > __? chip
  await page.click('#sna [data-q="prime"]'); x = await t(); assert.deepEqual([x.tri, x.miss, x.voice], [0, 1, 'b2.mp3'], 'wrong chip → hint b2'); assert.match(x.cap, /cuts half at once/);
  await page.click('#sna [data-q="gt"]'); assert.ok(await page.isVisible('#sna #sn-a'), 'picking > __? opens the number box (neutral)');
  await page.fill('#sna #sn-a', '30'); await page.click('#sna #sn-ask'); x = await t();
  assert.deepEqual([x.tri, x.miss, x.logs], [0, 2, 0], 'asking > 30 is not the task: the 2nd miss');
  assert.ok(await hl('[data-q="gt"]'), 'the teacher points at the > __? chip');
  await page.click('#sna [data-q="gt"]'); await page.fill('#sna #sn-a', '50'); await page.click('#sna #sn-ask'); x = await t();
  assert.deepEqual([x.tri, x.logs], [1, 1], '> 50 ? asked → the next stage');
  assert.deepEqual(await page.evaluate(() => { const L = SNAnim._st().g.log[0], Q = SN._qs.find((q) => q[0] === 'gt'); return [L.txt, L.ans === Q[3](SNAnim._st().g.n, 50)]; }), ['> 50?', true], 'the answer comes from the game\'s own table');
  // stage 2: any question (caption only — the approved voices are a1–a7 + b1–b4)
  assert.match(x.cap, /any kind/); assert.equal(x.voice, null, 'stage 2 has no voice of its own');
  await page.click('#sna [data-n="67"]'); x = await t(); assert.deepEqual([x.tri, x.miss], [1, 1], 'tapping the board first = the caption hint'); assert.match(x.cap, /Ask one question first/);
  await page.click('#sna [data-q="gt"]'); await page.fill('#sna #sn-a', '50'); await page.click('#sna #sn-ask');
  x = await t(); assert.deepEqual([x.tri, x.logs], [1, 1], 'the same question again: Already asked, neutral');
  assert.match(await page.textContent('#sna #sn-toast'), /Already asked/);
  await page.click('#sna [data-q="unit"]'); await page.fill('#sna #sn-a', '77'); await page.click('#sna #sn-ask');
  x = await t(); assert.deepEqual([x.tri, x.logs], [1, 1], 'a bad number: neutral'); assert.match(await page.textContent('#sna #sn-toast'), /Enter 0–9/);
  await page.click('#sna [data-q="div3"]'); x = await t(); assert.deepEqual([x.tri, x.voice, x.logs], [2, 'b3.mp3', 2], 'a no-number chip asks at once → stage 3, voice b3');
  // stage 3: the app answers 2–3 more until 2–3 numbers are left (each from the game's own table)
  await page.waitForTimeout(4300);
  const g3 = await page.evaluate(() => SNAnim._st().g.log.map((L) => [L.txt, L.ans]));
  assert.ok(g3.length >= 4 && g3.length <= 5, 'the app asked 2–3 more (' + (g3.length - 2) + ')');
  assert.deepEqual(await page.evaluate(() => { const g = SNAnim._st().g; return g.log.map((L) => { const Q = SN._qs.find((q) => q[0] === L.id); return L.ans === !!Q[3](g.n, L.a, L.b); }).filter((ok) => !ok); }), [], 'every extra answer is true');
  let L = await live(); assert.ok(L.length >= 2 && L.length <= 3 && L.includes(67), '2–3 numbers left, the secret among them (' + L.join(',') + ')');
  // a wrong guess = hint b4 and really 🎫 +1; the right one = Ready!
  const w1 = L.find((n) => n !== 67);
  await page.click('#sna [data-n="' + w1 + '"]'); x = await t();
  assert.deepEqual([x.tri, x.miss, x.voice], [2, 1, 'b4.mp3'], 'wrong → the hint b4'); assert.match(x.cap, /still open/);
  assert.ok(await page.$eval('#sna [data-n="' + w1 + '"]', (e) => e.disabled && e.classList.contains('bad')), 'the wrong cell is marked, 🎫 +1 for real');
  await page.click('#sna [data-n="67"]'); x = await t(); assert.deepEqual([x.tri, x.voice], [3, null], 'right → Ready!'); assert.match(x.cap, /^Ready!/);
  assert.equal(await page.textContent('#sna #sn-final'), '🎯 67', 'the end screen behind it');
  assert.ok(await fits(page), '390 px: nothing sideways, the bar\'s buttons inside');
  await page.click('#sna-play'); assert.ok(await page.isVisible('#sn-start') && !(await page.$('#sna')), '▸ Play → the lobby');
  assert.deepEqual(await page.evaluate(() => window.__logged.filter((g) => g === 'secret')), [], 'no GameLog (no game_plays row) during the whole tutorial');
  assert.deepEqual(await page.evaluate(() => [SN._g(), localStorage.getItem('snBest_h1'), localStorage.getItem('snBest_h4')]), [null, null, null], 'no game played, nothing saved');
  // the 2nd wrong guess shows the number with Next ▸
  await page.evaluate(() => { SN.howTo(); SNAnim.begin(); for (let k = 0; k < 6; k++) SNAnim.next(); SNAnim.tryIt(); const st = SNAnim._st(); st.g.n = 42;
    SN.pick('gt'); document.getElementById('sn-a').value = '50'; SN.ask(); SN.pick('even'); });
  x = await t(); assert.equal(x.tri, 2);
  await page.waitForTimeout(4300); L = await live();
  const [wa, wb] = L.filter((n) => n !== 42);
  await page.evaluate((n) => SN.cell(n), wa); await page.evaluate((n) => SN.cell(n != null ? n : 99), wb);
  x = await t(); assert.deepEqual([x.shown, x.tri], [true, 2], 'the 2nd wrong shows the answer'); assert.match(x.cap, /^It was 42!/);
  assert.equal(await page.textContent('#sna #sn-final'), '🎯 42', 'the number shown on the real end screen');
  await page.click('#sna-tnext'); assert.match((await t()).cap, /^Ready!/);
  await page.click('#sna-skip'); assert.ok(await page.isVisible('#sn-start'), '✕ skips the try');
  assert.deepEqual(page.errors, []);

  // ---- a ?sn= invite link skips it
  const dl = await mk(); await dl.evaluate(() => applyTabDeepLink(new URLSearchParams('sn=1234'))); await dl.waitForTimeout(900);
  assert.deepEqual(await dl.evaluate(() => [!!document.querySelector('#sna'), SNAnim.active(), getComputedStyle(document.getElementById('snModal')).display, window.__auds.filter((a) => !a.paused && /secret-voice\//.test(a.src)).length]), [false, false, 'flex', 0], '?sn=: the friends tab, no tutorial, no voice');
  assert.deepEqual(dl.errors, []);

  // ---- reduced motion: still, waits too; 320 px
  const rp = await mk({ reduced: true, vp: { width: 320, height: 640 } });
  await rp.evaluate(() => secretOpen());
  assert.ok(await rp.$eval('#sna', (e) => e.classList.contains('still')), 'reduced motion: still');
  assert.deepEqual(await rp.evaluate(() => [SNAnim._wait(), SNAnim._played().length]), [true, 0], 'reduced motion: waits for the tap');
  assert.ok(await fits(rp), '320 px: waiting');
  await rp.click('#sna-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, '320 px: the tap starts it');
  for (let k = 0; k < 7; k++) { if (k) await rp.evaluate(() => SNAnim.next()); assert.ok(await fits(rp), '320 px: step ' + (k + 1)); }
  await rp.click('#sna-try'); assert.ok(await fits(rp), '320 px: Try it');
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('sn-tutorial-qa: OK — first open paused (no voice 3 s) with ▶ Start tutorial · 📄 Rules · ✕, the tap plays a1, 7 steps a1…a7 in order on the real screens (board + 🎫, help rail, > 50 ? asked and 1–50 crossed, Even? once ✗, wrong tap ✗ 🎫 +1, end 🏅, 🤖 │ 🌐), music ducked, ⏸ ▶ ⏭ ↺, demo inert, 📄 Rules and back, ✕ = snAnimSeen, ❓ replays, Try it: > 50 ? (hint b2, 2nd miss points at the chip), any question (Already asked / bad number neutral), the app answers 2–3 more → 2–3 left, guess (hint b4 + 🎫 +1, 2nd wrong = the number + Next ▸), Ready! ▸ Play, no GameLog, nothing saved; ?sn= skips it; reduced motion; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
