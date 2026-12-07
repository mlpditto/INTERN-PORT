// V101.439 💰 Sealed Bid · ▸ Try it on the REAL index.html, 390×844: after the demo the last step offers ▸ Play and ▸ Try it; Try it
// puts ME on the real round screen (prize ⭐ 6, next ⭐ 1, the bots have sealed): − / ＋ and the quick picks move my bid, 🔒 Seal at 8
// takes ⭐ 6 for 💰 8 (Seal at another number = a hint + voice b2, nothing sealed); Next prize ▸; ⭐ 1 now: Seal with 8 = a hint + b5,
// 0 then 🔒 Seal = Baron takes it and I keep my 💰 17, b6; ▸ Play → the lobby and the tutorial is done for good (sbAnimSeen); captions
// TH + KR on hover; ✕ skips it; no real game is touched; 320 px: nothing sideways.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']) assert.ok(fs.statSync(path.resolve('public/sealed-voice/' + f + '.mp3')).size > 10000, 'sealed-voice/' + f + '.mp3 is there');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off'); localStorage.setItem('sbSound', 'off');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
    window.__last = () => { const v = window.__auds.filter((a) => /sealed-voice\//.test(a.src)).slice(-1)[0]; return v ? v.src.replace(/^.*sealed-voice\//, '') : null; };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); sealedOpen(); });
  const s = () => page.evaluate(() => {
    const g = SBAnim._st().g, e = document.querySelector('#sba #sb-val');
    return { t: SBAnim._try(), val: e ? e.firstChild.textContent : null, prize: (document.querySelector('#sba #sb-prize b') || {}).textContent, cap: (document.getElementById('sba-cap') || {}).textContent,
      voice: window.__last(), hints: SBAnim._hints(), phase: g.phase, round: g.round, mine: g.bids[0], chips: g.players[0].chips, stars: g.players[0].stars,
      out: ((document.querySelector('#sba #sb-out') || {}).textContent || '').trim() };
  });
  const hl = (q) => page.$eval('#sba ' + q, (b) => b.classList.contains('sba-hl'));

  // the last demo step offers both
  await page.evaluate(() => { for (let k = 0; k < 6; k++) SBAnim.next(); });
  assert.deepEqual(await page.$$eval('#sba-bar .sb-endrow button', (b) => b.map((x) => x.textContent)), ['▸ Play', '▸ Try it']);
  await page.click('#sba-try');
  let v = await s(); assert.deepEqual([v.t, v.prize, v.val, v.phase, v.voice], [0, '⭐ 6', '0', 'bid', 'b1.mp3'], 'my round: ⭐ 6, voice b1');
  assert.equal(await page.textContent('#sba-who'), '🎓 Coach', 'Try it: always 🎓 Coach');
  assert.equal(await page.textContent('#sba span#sb-next'), 'next: ⭐ 1');
  assert.equal(await page.$$eval('#sba .sb-seat .st', (e) => e.map((x) => x.textContent).join('')), '⏳✅✅✅', 'the bots have sealed, I have not');
  const tip = await page.$eval('#sba-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await hl('#sb-q3'), '+5 is the one to press');
  // a wrong Seal (0): a hint, nothing sealed
  await page.click('#sba #sb-seal'); v = await s();
  assert.deepEqual([v.t, v.hints, v.voice, v.mine], [0, 1, 'b2.mp3', null], 'Seal at 0 = a hint, not sealed'); assert.match(v.cap, /^Not yet/);
  await page.click('#sba #sb-q3'); assert.equal((await s()).val, '5'); assert.ok(await hl('#sb-q2'), 'then +3');
  await page.click('#sba #sb-plus'); await page.click('#sba #sb-plus'); await page.click('#sba #sb-plus'); await page.click('#sba #sb-plus'); assert.equal((await s()).val, '9');
  await page.click('#sba #sb-minus'); assert.equal((await s()).val, '8', '− / ＋ move it'); assert.ok(await hl('#sb-seal'), 'at 8: 🔒 Seal lights up');
  await page.click('#sba #sb-seal'); v = await s();
  assert.deepEqual([v.t, v.phase, v.chips, v.stars, v.voice], [1, 'show', 17, 6, 'b3.mp3'], 'I take ⭐ 6 for 💰 8, voice b3');
  assert.match(v.out, /^🏆 You take ⭐ 6/);
  assert.ok(await page.isVisible('#sba button#sb-next') && await hl('button#sb-next'), 'Next prize ▸ is there and marked');
  await page.click('#sba button#sb-next'); v = await s();
  assert.deepEqual([v.t, v.round, v.prize, v.val, v.voice], [2, 2, '⭐ 1', '8', 'b4.mp3'], '⭐ 1 now; my 8 carried; voice b4'); assert.ok(await hl('#sb-q0'), '0 is the one to press');
  // a wrong Seal (8): a hint; 0 then Seal: Baron takes ⭐ 1, I keep my 💰
  await page.click('#sba #sb-seal'); v = await s(); assert.deepEqual([v.t, v.hints, v.voice, v.mine], [2, 2, 'b5.mp3', null], 'Seal at 8 = a hint');
  await page.click('#sba #sb-q0'); await page.click('#sba #sb-seal'); v = await s();
  assert.deepEqual([v.t, v.phase, v.chips, v.voice], [3, 'show', 17, 'b6.mp3'], 'bid 0 → I keep 💰 17, voice b6');
  assert.match(v.out, /^🏆 Baron takes ⭐ 1/); assert.match(v.cap, /^Well done/);
  assert.equal(!!(await page.$('#sba button#sb-next:visible')), false, 'no Next prize once done');
  assert.equal(await page.evaluate(() => SB._g()), null, 'no real game touched');
  await page.click('#sba-play'); assert.ok(await page.isVisible('#sb-start'), '▸ Play → the lobby');
  assert.equal(await page.evaluate(() => localStorage.getItem('sbAnimSeen')), '1');
  // ✕ skips it
  await page.click('#sb-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) SBAnim.next(); }); await page.click('#sba-try');
  await page.click('#sba-skip'); assert.ok(await page.isVisible('#sb-start') && !(await page.$('#sba')), '✕ skips the try');
  await page.setViewportSize({ width: 320, height: 640 }); await page.click('#sb-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) SBAnim.next(); }); await page.click('#sba-try');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#sbModal .modal-content').scrollWidth <= document.querySelector('#sbModal .modal-content').clientWidth + 1), '320 px: nothing sideways');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('sealed-try-qa: OK — ▸ Try it on the real round screen: ⭐ 6, +5 / ＋ / − then 🔒 Seal at 8 (a wrong Seal = hint b2) → I take ⭐ 6 for 💰 8, Next prize ▸, ⭐ 1: Seal at 8 = hint b5, 0 + Seal → Baron takes it, I keep 💰 17, b6, ▸ Play → lobby, sbAnimSeen; TH + KR captions; ✕ skips; no real game touched; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
