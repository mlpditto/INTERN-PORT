// V101.445 🌙 Midnight Market · ▸ Try it on the REAL index.html, 390×844: after the demo the last step offers ▸ Play and ▸ Try it; Try it
// puts ME on the real table at my second swap (⬅ 2, my turn, I hold 🪙 3, the 🗑 wears my 💎 6 tag): a card tap or ⇄ before 👁 = a hint +
// voice b2; 👁 Peek, then 💼 2 = a hint; 👁 Peek, then 💼 1 = it is 💎 5, voice b3; ⇄ Swap with another card = a hint + b4, nothing
// swapped; 🗑 then ⇄ Swap = my 💎 6 back, the cards turn: 💎 6 × 1 = +6, b5; ▸ Play → the lobby and the tutorial is done for good
// (mmAnimSeen); captions TH + KR on hover; ✕ skips it; no real game is touched; 320 px: nothing sideways.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['b1', 'b2', 'b3', 'b4', 'b5']) assert.ok(fs.statSync(path.resolve('public/midnight-voice/' + f + '.mp3')).size > 10000, 'midnight-voice/' + f + '.mp3 is there');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('mmSound', 'off');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
    window.__last = () => { const v = window.__auds.filter((a) => /midnight-voice\//.test(a.src)).slice(-1)[0]; return v ? v.src.replace(/^.*midnight-voice\//, '') : null; };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); midnightOpen(); });
  const s = () => page.evaluate(() => {
    const g = MMAnim._st().g, u = MMAnim._st().ui, t = (q) => { const e = document.querySelector('#mma ' + q); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
    return { t: MMAnim._try(), cap: (document.getElementById('mma-cap') || {}).textContent, voice: window.__last(), hints: MMAnim._hints(), phase: g.phase, pass: g.pass, p0: g.at.p0.k + g.at.p0.n,
      peekLeft: g.players[0].peek, peek: u.peek, sel: u.sel, mine: t('#mm-mine .mm-card'), bin: t('#mm-s-b .mm-kn'), f0: t('#mm-s-f0 .mm-kn'), guide: t('#mm-guide b'), swaps: g.log.filter((l) => l.by === 0).length };
  });
  const hl = (q) => page.$eval('#mma ' + q, (b) => b.classList.contains('mma-hl'));

  // the last demo step offers both
  await page.evaluate(() => { for (let k = 0; k < 6; k++) MMAnim.next(); });
  assert.deepEqual(await page.$$eval('#mma-bar .mma-endrow button', (b) => b.map((x) => x.textContent)), ['▸ Play', '▸ Try it']);
  await page.click('#mma-try');
  let v = await s(); assert.deepEqual([v.t, v.phase, v.pass, v.mine, v.bin, v.guide, v.voice, v.swaps], [0, 'swap', 2, '🪙3', '💎6', 'Your turn · swap 2 of 2', 'b1.mp3', 1], 'my second swap: 🪙 3 in hand, the 🗑 wears my 💎 6, voice b1');
  assert.equal(await page.textContent('#mma-who'), '🎓 Coach', 'Try it: the Coach speaks');
  const tip = await page.$eval('#mma-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await hl('#mm-peek'), '👁 Peek is the one to press');
  // wrong: a card before 👁
  await page.click('#mma #mm-s-p1'); v = await s();
  assert.deepEqual([v.t, v.hints, v.voice, v.sel, v.swaps], [0, 1, 'b2.mp3', null, 1], 'a card before 👁 = a hint'); assert.match(v.cap, /^Not yet/);
  await page.click('#mma #mm-peek'); v = await s(); assert.equal(v.peek, true); assert.ok(await hl('#mm-s-f0'), 'then 💼 1');
  await page.click('#mma #mm-peek'); assert.equal((await s()).peek, false, '👁 again = off'); await page.click('#mma #mm-peek');
  // wrong: the other 💼
  await page.click('#mma #mm-s-f1'); v = await s(); assert.deepEqual([v.t, v.hints, v.voice, v.peekLeft], [0, 2, 'b2.mp3', 1], '💼 2 = a hint, the peek is not used');
  await page.click('#mma #mm-s-f0'); v = await s();
  assert.deepEqual([v.t, v.peekLeft, v.f0, v.voice, v.peek], [1, 0, '💎5', 'b3.mp3', false], '👁 💼 1 = 💎 5, voice b3'); assert.match(v.cap, /^The Buyer has 💎/);
  assert.equal(await page.textContent('#mma #mm-peek'), '👁 Peek · 0'); assert.ok(await hl('#mm-s-b'), 'the 🗑 is the one to tap');
  // wrong: ⇄ with Fox
  await page.click('#mma #mm-s-p1'); assert.equal((await s()).sel, 'p1'); await page.click('#mma #mm-swap'); v = await s();
  assert.deepEqual([v.t, v.hints, v.voice, v.swaps, v.p0], [1, 3, 'b4.mp3', 1, 'G3'], '⇄ Fox = a hint, nothing swapped'); assert.match(v.cap, /^Tap the 🗑/);
  await page.click('#mma #mm-s-b'); assert.ok(await hl('#mm-swap'), 'then ⇄ Swap'); assert.equal(await page.textContent('#mma #mm-swap'), '⇄ Swap with 🗑');
  await page.click('#mma #mm-swap'); v = await s();
  assert.deepEqual([v.t, v.phase, v.p0, v.voice], [2, 'show', 'J6', 'b5.mp3'], 'my 💎 6 back, the cards turn, b5'); assert.match(v.cap, /^Well done/);
  assert.match(await page.textContent('#mma #mm-res .mm-row.me'), /^You💎 ×1.*\+6$/, '💎 6 × 1 = +6');
  assert.equal(!!(await page.$('#mma #mm-next:visible')), false, 'no ▸ Heist 2 once done');
  assert.equal(await page.evaluate(() => MM._g()), null, 'no real game touched');
  await page.click('#mma-play'); assert.ok(await page.isVisible('#mm-start'), '▸ Play → the lobby');
  assert.equal(await page.evaluate(() => localStorage.getItem('mmAnimSeen')), '1');
  // ✕ skips it
  await page.click('#mm-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) MMAnim.next(); }); await page.click('#mma-try');
  await page.click('#mma-skip'); assert.ok(await page.isVisible('#mm-start') && !(await page.$('#mma')), '✕ skips the try');
  await page.setViewportSize({ width: 320, height: 640 }); await page.click('#mm-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) MMAnim.next(); }); await page.click('#mma-try');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#mmModal .modal-content').scrollWidth <= document.querySelector('#mmModal .modal-content').clientWidth + 1), '320 px: nothing sideways');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('midnight-try-qa: OK — ▸ Try it on the real table, my second swap: a card before 👁 = hint b2, 👁 then 💼 2 = hint b2, 👁 then 💼 1 = 💎 5 (b3), ⇄ Fox = hint b4, 🗑 + ⇄ Swap = my 💎 6 back, the cards turn, 💎 6 × 1 = +6, b5, ▸ Play → lobby, mmAnimSeen; TH + KR captions; ✕ skips; no real game touched; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
