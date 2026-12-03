// V101.434 🃏 Liar's Ledger · ▸ Try it (owner pick B) on the REAL index.html, 390×844: after the demo the last step offers ▸ Play and
// ▸ Try it; Try it puts ME on the real turn screen (Dealer ≥ 6): ＋ / − move the number, Raise at 8 goes on (Raise at another number = a
// hint + voice b2, nothing said), then Ace ≥ 16 on my turn: Raise = a hint + b4, 🤥 Liar = the reveal 10 < 16, Ace loses a ❤, b5,
// ▸ Play → the lobby and the tutorial is done for good (llAnimSeen); captions TH + KR on hover; ✕ skips it; no real game is touched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (const f of ['b1', 'b2', 'b3', 'b4', 'b5']) assert.ok(fs.existsSync(path.resolve('public/liar-voice/' + f + '.mp3')), 'liar-voice/' + f + '.mp3 is there');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const k of ['internGuideSeen', 'journalTourSeen']) localStorage.setItem(k, '1'); localStorage.setItem('intern_theme', 'off');
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.resolve({ data: {} }) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
    window.__auds = []; window.Audio = function (src) { const a = { src: String(src || ''), loop: false, volume: 1, paused: true, onended: null, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; window.__auds.push(a); return a; };
    window.__last = () => { const v = window.__auds.filter((a) => /liar-voice\//.test(a.src)).slice(-1)[0]; return v ? v.src.replace(/^.*liar-voice\//, '') : null; };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); liarOpen(); });
  const s = () => page.evaluate(() => ({ t: LLAnim._try(), val: (document.querySelector('#lla #ll-val') || {}).firstChild ? document.querySelector('#lla #ll-val').firstChild.textContent : null,
    claim: (document.querySelector('#lla #ll-claim b, #lla #ll-called b') || {}).textContent || null, cap: (document.getElementById('lla-cap') || {}).textContent, voice: window.__last(),
    hints: LLAnim._hints(), phase: LLAnim._st().g.phase, turn: LLAnim._st().g.turn }));

  // the last demo step offers both
  await page.evaluate(() => { for (let k = 0; k < 6; k++) LLAnim.next(); });
  assert.deepEqual(await page.$$eval('#lla-bar .ll-endrow button', (b) => b.map((x) => x.textContent)), ['▸ Play', '▸ Try it']);
  await page.click('#lla-try');
  let v = await s(); assert.deepEqual([v.t, v.claim, v.val, v.turn, v.voice], [0, '≥ 6', '7', 0, 'b1.mp3'], 'my turn: Dealer ≥ 6, voice b1');
  assert.equal(await page.textContent('#lla-who'), '🎓 Coach', 'Try it: always 🎓 Coach');
  const tip = await page.$eval('#lla-cap', (e) => e.title); assert.ok(/[฀-๿]/.test(tip) && /[가-힯]/.test(tip), 'caption: Thai + Korean on hover');
  assert.ok(await page.$eval('#lla #ll-plus', (b) => b.classList.contains('lla-hl')), '＋ is the one to press');
  // a wrong Raise (7): a hint, nothing said
  await page.click('#lla #ll-raise'); v = await s();
  assert.deepEqual([v.t, v.hints, v.voice, v.claim], [0, 1, 'b2.mp3', '≥ 6'], 'Raise at 7 = a hint, not said');
  assert.match(v.cap, /^Not yet/);
  await page.click('#lla #ll-plus'); await page.click('#lla #ll-plus'); assert.equal((await s()).val, '9'); await page.click('#lla #ll-minus'); assert.equal((await s()).val, '8', '＋ / − move it');
  assert.ok(await page.$eval('#lla #ll-raise', (b) => b.classList.contains('lla-hl')), 'at 8: Raise lights up');
  await page.click('#lla #ll-raise'); v = await s();
  assert.deepEqual([v.t, v.claim, v.turn, v.voice], [1, '≥ 16', 0, 'b3.mp3'], 'I said 8 · Ace ≥ 16 on my turn, voice b3');
  // a wrong Raise now: a hint; 🤥 Liar: the reveal
  await page.click('#lla #ll-raise'); v = await s(); assert.deepEqual([v.t, v.hints, v.voice], [1, 2, 'b4.mp3'], 'Raise = a hint to call');
  await page.click('#lla .ll-liar'); v = await s();
  assert.deepEqual([v.t, v.phase, v.voice], [2, 'show', 'b5.mp3'], 'Liar → the reveal, voice b5');
  assert.match(await page.textContent('#lla #ll-total'), /10 < 16/); assert.match(await page.textContent('#lla #ll-out'), /Ace loses a ❤/);
  assert.equal(await page.evaluate(() => LL._g()), null, 'no real game touched');
  await page.click('#lla-play'); assert.ok(await page.isVisible('#ll-start'), '▸ Play → the lobby');
  assert.equal(await page.evaluate(() => localStorage.getItem('llAnimSeen')), '1');
  // ✕ skips it
  await page.click('#ll-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) LLAnim.next(); }); await page.click('#lla-try');
  await page.click('#lla-skip'); assert.ok(await page.isVisible('#ll-start') && !(await page.$('#lla')), '✕ skips the try');
  await page.setViewportSize({ width: 320, height: 640 }); await page.click('#ll-help'); await page.evaluate(() => { for (let k = 0; k < 6; k++) LLAnim.next(); }); await page.click('#lla-try');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320 px: nothing sideways');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('liar-try-qa: OK — ▸ Try it on the real turn screen: Dealer ≥ 6, ＋/− then Raise at 8 (a wrong Raise = hint b2), Ace ≥ 16 on my turn, 🤥 Liar (a Raise = hint b4) → reveal 10 < 16, b5, ▸ Play → lobby, llAnimSeen; TH + KR captions; ✕ skips; no real game touched; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
