// V101.433 🃏 Liar's Ledger · 🎵 music + the animated tutorial (owner picks: liar-anime3 loop · tutorial A) on the REAL index.html, 390×844.
// V101.460: every start (first open, ❓) opens PAUSED on step 1 and waits for ▶ Start tutorial (owner 2026-12-04).
// Proves: the first open plays the tutorial on the real screens (seats, claim, my cards, the reveal), 7 steps in order with their
// captions (English, Thai + Korean on hover) and voices (teacher a1…a7, players p2…p5, in order: one ends → the next plays) while the
// state moves as the voices say (Dealer ≥ 5, my ＋ to 7 and Raise, Ace ≥ 14, Joker 🤥, the reveal 11 < 14, Ace loses a ❤); ⏸ stops the
// voice and ▶ goes on; ⏭ and ↺; 📄 Rules opens the one-page rules and ✕ there comes back; ✕ / ▸ Play end it for good (llAnimSeen)
// and the next open goes to the lobby; ❓ replays it; a real game in progress is not touched by it and goes on afterwards; reduced
// motion = no movement; the demo buttons do nothing. Music: starts on the open (a tap), assets/sounds/liar-bgm.mp3, loops, 0.25,
// 0.08 while any voice plays, 🔇 stops it (kept), ✕ closing the game stops it, the page hidden pauses it; the file is there.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'p2', 'p3', 'p4', 'p5']) assert.ok(fs.existsSync(path.resolve('public/liar-voice/' + f + '.mp3')), 'liar-voice/' + f + '.mp3 is there');
assert.ok(fs.statSync(path.resolve('public/assets/sounds/liar-bgm.mp3')).size > 50000, 'the music file is there');

(async () => {
  const browser = await chromium.launch();
  const mk = async (reduced) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript(() => {
      for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
      window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
      const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
      // a fake <audio>: records what plays; a test ends a voice with __end()
      window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
      window.__voice = () => window.__auds.filter((a) => /liar-voice\//.test(a.src) && !a.paused).slice(-1)[0];
      window.__end = () => { const v = window.__voice(); if (v && v.onended) { v.paused = true; v.onended(); } };
      window.__bgm = () => window.__auds.find((a) => /liar-bgm/.test(a.src));
    });
    await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
    await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });
    return page;
  };
  const page = await mk(false);
  const v = () => page.evaluate(() => ({ i: LLAnim._i(), cap: document.getElementById('lla-cap') && document.getElementById('lla-cap').textContent, voice: (window.__voice() || {}).src || null,
    claim: (document.querySelector('#lla #ll-claim b') || {}).textContent || null, val: (document.querySelector('#lla #ll-val') || {}).firstChild ? document.querySelector('#lla #ll-val').firstChild.textContent : null,
    turn: LLAnim._st().g.turn, phase: LLAnim._st().g.phase, vol: (window.__bgm() || {}).volume }));
  const file = (s) => s && s.replace(/^.*liar-voice\//, '');

  // V101.460 (owner 2026-12-04: "เกมที่มี tutorial แบบ animation จะยังไม่ auto play ทันที user ควรกดก่อนเสมอ"): every start opens PAUSED
  // on step 1 — no voice made, no timers, nothing moves — with a big ▶ Start tutorial (+ ✕ and 📄 Rules); that tap plays the first voice inside it.
  const waitsForTap = async (pg, what, rules) => {
    const n0 = await pg.evaluate(() => window.__auds.filter((a) => /liar-voice\//.test(a.src)).length);
    const look = () => pg.evaluate(() => ({ i: LLAnim._i(), wait: LLAnim._wait(), played: LLAnim._played().length, voices: window.__auds.filter((a) => /liar-voice\//.test(a.src)).length,
      still: document.getElementById('lla').classList.contains('still'), start: !!document.getElementById('lla-start'), pause: !!document.getElementById('lla-pause'), st: JSON.stringify(LLAnim._st()) }));
    const want = await look();
    assert.deepEqual([want.i, want.wait, want.played, want.voices, want.still, want.start, want.pause], [0, true, 0, n0, true, true, false], what + ': opens paused on step 1 — no voice, the big ▶ Start tutorial, nothing moving');
    await pg.waitForTimeout(3200);
    assert.deepEqual(await look(), want, what + ': 3 s later still step 1, no voice made, the scene unchanged (no timers)');
    assert.ok(await pg.isVisible('#lla-start') && await pg.isVisible('#lla-skip') && await pg.isVisible('#lla-rules'), what + ': ▶ Start tutorial, ✕ and 📄 Rules');
    assert.equal(await pg.textContent('#lla-start'), '▶ Start tutorial'); assert.ok(/[฀-๿]/.test(await pg.$eval('#lla-start', (e) => e.title)), 'Thai on hover');
    const b = await pg.$eval('#lla-start', (e) => e.getBoundingClientRect()); assert.ok(b.height >= 48 && b.width >= 200, what + ': a big button');
    if (rules) { await pg.click('#lla-rules'); assert.ok(await pg.isVisible('#ll-tour'), '📄 Rules while waiting'); await rules(); assert.deepEqual(await look(), want, what + ': back from 📄 Rules, still waiting'); }
    const tapped = await pg.evaluate(() => { document.getElementById('lla-start').click(); const v = window.__voice(); return { src: v && v.src.replace(/^.*\//, ''), i: LLAnim._i(), wait: LLAnim._wait(), paused: LLAnim._paused() }; });
    assert.deepEqual(tapped, { src: 'a1.mp3', i: 0, wait: false, paused: false }, what + ': the tap plays the first voice inside it');
  };
  // ---- first open: the tutorial on the real screens, music on
  await page.evaluate(() => liarOpen());
  assert.ok(await page.isVisible('#lla'), 'the first open plays the tutorial');
  assert.ok(await page.isVisible('#lla #ll-seats') && await page.isVisible('#lla .ll-cards'), 'on the real game screen');
  assert.deepEqual(await page.$$eval('#lla .ll-cards .ll-card', (c) => c.map((x) => x.textContent)), ['1', '3', '2'], 'my scripted hand');
  const bgm = await page.evaluate(() => { const b = window.__bgm(); return b && { src: b.src, loop: b.loop, paused: b.paused }; });
  assert.deepEqual(bgm, { src: 'assets/sounds/liar-bgm.mp3', loop: true, paused: false }, 'the music starts on the open, loops');
  await waitsForTap(page, 'first open', () => page.evaluate(() => LL.tourEnd()));
  let s = await v(); assert.equal(s.i, 0); assert.equal(file(s.voice), 'a1.mp3'); assert.equal(s.vol, 0.08, 'ducked under the voice');
  assert.match(s.cap, /^Everyone gets 3 hidden cards/);
  const tip = await page.$eval('#lla-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  // walk the voices: each one ending plays the next; the state moves with them
  const order = [], whoOf = {};   // V101.443 the speaker badge on each voice line
  for (let k = 0; k < 40 && order.length < 11; k++) {
    const cur = file((await v()).voice); if (cur && order[order.length - 1] !== cur) order.push(cur);
    if (cur && !(cur in whoOf)) whoOf[cur] = await page.textContent('#lla-who');
    await page.evaluate(() => window.__end()); await page.waitForTimeout(800);
    if (cur === 'p2') { s = await v(); assert.deepEqual([s.claim, s.turn], ['≥ 5', 0], 'Dealer says ≥ 5, my turn'); }
    if (cur === 'a3') { s = await v(); assert.equal(s.val, '7', 'my ＋ to 7'); }
    if (cur === 'p3') { s = await v(); assert.equal(s.turn, 1, 'I raised: Ace to play'); }
    if (cur === 'p4') { s = await v(); assert.deepEqual([s.claim, s.turn], ['≥ 14', 2], 'Ace says ≥ 14'); }
    if (cur === 'p5') { s = await v(); assert.equal(s.phase, 'show', 'Joker called: the reveal'); }
  }
  assert.deepEqual(order, ['a1', 'a2', 'p2', 'a3', 'p3', 'p4', 'a4', 'a5', 'p5', 'a6', 'a7'].map((x) => x + '.mp3'), 'the voices in order: teacher and players');
  assert.deepEqual(whoOf, { 'a1.mp3': '🎓 Coach', 'a2.mp3': '🎓 Coach', 'p2.mp3': '🤖 Dealer', 'a3.mp3': '🎓 Coach', 'p3.mp3': '🙂 You', 'p4.mp3': '🤖 Ace', 'a4.mp3': '🎓 Coach', 'a5.mp3': '🎓 Coach', 'p5.mp3': '🤖 Joker', 'a6.mp3': '🎓 Coach', 'a7.mp3': '🎓 Coach' }, 'the badge names the speaker: 🎓 Coach, or the bot whose line plays');
  assert.equal(await page.textContent('#lla-who'), '🎓 Coach', 'nothing playing: 🎓 Coach');
  s = await v(); assert.equal(s.i, 6); assert.equal(s.vol, 0.25, 'back to 0.25 once the voice ends');
  assert.match(await page.textContent('#lla #ll-total'), /Table total 11/); assert.match(await page.textContent('#lla #ll-out'), /Ace loses a ❤/);
  assert.ok(await page.isVisible('#lla-play'), 'the last step waits on ▸ Play');
  assert.equal(!!(await page.$('#lla #ll-next:visible')), false, 'the real Next is hidden in the demo');
  // the demo buttons do nothing to a real game
  await page.evaluate(() => { LLAnim.restart(); LLAnim.next(); LLAnim.next(); });
  await page.evaluate(() => { LL.add(1); LL.raise(); LL.liar(); }); assert.equal(await page.evaluate(() => LL._g()), null, 'no real game started by the demo buttons');
  // ⏸ / ▶
  await page.click('#lla-pause'); assert.equal(await page.evaluate(() => [LLAnim._paused(), !!window.__voice()].join()), 'true,false', '⏸ stops the voice');
  assert.equal(await page.textContent('#lla-who'), '🎓 Coach', '⏸: 🎓 Coach');
  await page.click('#lla-pause'); assert.equal(file((await v()).voice), 'a3.mp3', '▶ says this step again');
  await page.click('#lla-next'); assert.equal((await v()).i, 3, '⏭ next step'); await page.click('#lla-again'); assert.equal((await v()).i, 0, '↺ from the top');
  // 📄 Rules and back
  await page.click('#lla-rules'); assert.ok(await page.isVisible('#ll-tour'), '📄 the one-page rules');
  await page.evaluate(() => LL.tourEnd()); assert.ok(await page.isVisible('#lla'), '✕ there comes back to the tutorial');
  // ✕: for good; the next open = the lobby; ❓ replays
  await page.click('#lla-skip'); assert.equal(await page.evaluate(() => localStorage.getItem('llAnimSeen')), '1');
  assert.ok(await page.isVisible('#ll-start'), 'then the lobby');
  await page.evaluate(() => { LL.close(); liarOpen(); }); assert.ok(await page.isVisible('#ll-start'), 'the next open = the lobby');
  // a real game: ❓ pauses it, the tutorial ends back in it
  await page.evaluate(() => { LL._bots(60000, 60000); LL.start(5); }); const before = await page.evaluate(() => JSON.stringify(LL._g().players.map((p) => p.hand)));
  await page.click('#ll-help'); assert.ok(await page.isVisible('#lla'), '❓ replays the tutorial');
  await waitsForTap(page, '❓ replay');
  await page.click('#lla-skip'); assert.ok(await page.isVisible('#ll-seats') && !(await page.$('#lla')), 'back in my game');
  assert.equal(await page.evaluate(() => JSON.stringify(LL._g().players.map((p) => p.hand))), before, 'my game untouched');
  // music: 🔇 / 🔊, hidden page, close
  await page.click('#ll-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '🔇 stops the music');
  assert.equal(await page.evaluate(() => localStorage.getItem('llSound')), 'off');
  await page.click('#ll-snd'); assert.equal(await page.evaluate(() => window.__bgm().paused), false, '🔊 starts it again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await page.evaluate(() => window.__bgm().paused), false, 'and it comes back');
  await page.evaluate(() => LL.close()); assert.equal(await page.evaluate(() => window.__bgm().paused), true, '✕ closing the game stops it');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(page.errors, []);

  // ---- reduced motion: still
  const rp = await mk(true);
  await rp.evaluate(() => liarOpen());
  assert.ok(await rp.$eval('#lla', (e) => e.classList.contains('still')), 'reduced motion: no movement');
  assert.deepEqual(await rp.evaluate(() => [LLAnim._wait(), LLAnim._i(), LLAnim._played().length, !!window.__voice()]), [true, 0, 0, false], 'reduced motion: waits for the tap too');
  await rp.click('#lla-start'); assert.match(await rp.evaluate(() => window.__voice().src), /a1\.mp3$/, 'reduced motion: the tap starts it');
  await rp.setViewportSize({ width: 320, height: 640 });
  assert.ok(await rp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320 px: nothing sideways');
  // V101.443 at 320 px a bot's name fits the badge on one line (Dealer, the longest in the demo)
  await rp.evaluate(() => { LLAnim.next(); window.__end(); });
  const fit = await rp.evaluate(() => { const w = document.getElementById('lla-who'), b = document.getElementById('lla-bar').getBoundingClientRect(), r = w.getBoundingClientRect(), lh = parseFloat(getComputedStyle(w).lineHeight);
    return { t: w.textContent, one: r.height <= lh + 4, cut: w.scrollWidth > w.clientWidth + 1, inBox: r.left >= b.left && r.right <= b.right }; });
  assert.deepEqual(fit, { t: '🤖 Dealer', one: true, cut: false, inBox: true }, '320 px: 🤖 Dealer on one line in the box');
  assert.ok(await rp.evaluate(() => { const b = document.getElementById('lla-bar').getBoundingClientRect(); return [...document.querySelectorAll('#lla-bar .lla-ctl button')].every((x) => x.getBoundingClientRect().right <= b.right && x.scrollWidth <= x.clientWidth + 1); }), '320 px: ⏸ ⏭ ↺ 📄 Rules ✕ all inside the box');
  assert.deepEqual(rp.errors, []);
  await browser.close();
  console.log('liar-anim-qa: OK — first open = the tutorial on the real screens, 7 steps, captions TH + KR, voices a1…a7 / p2…p5 in order with the state moving (Dealer ≥ 5, ＋ 7, Raise, Ace ≥ 14, Joker 🤥, 11 < 14, Ace −❤), the badge 🎓 Coach / 🤖 Dealer · 🤖 Ace · 🤖 Joker on their lines, ⏸ ▶ ⏭ ↺, 📄 Rules and back, ✕ = for good, ❓ replays, a real game untouched; music liar-bgm loops at 0.25, 0.08 under voices, 🔇 / hidden / close stop it; reduced motion still; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
