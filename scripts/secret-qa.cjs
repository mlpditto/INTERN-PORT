// V101.378 🔢 เลขลับ · โหมดฝึก 🤖 (owner 2026-11-26, docs/MIND-GAMES-PLAN.md §3, mockup-secret-number/) on the REAL index.html, 390×844.
// Proves: the 5th tile in the games row opens it; the first open shows the ONE-page tour (V101.395, owner pick A: 5 lines, no Next, no
// empty block) read aloud line after line (t1…t5, the line being read framed), ▸ Start → lobby, ❓ replays, 🔊/🔇 kept;
// every menu question answers truthfully over 2000 random (number, question) pairs; the live set never drops the secret; 🟩 crosses
// out what the answers rule out and a tap on a live number guesses; ✏️ crosses only what you tap (✏️ ขีด) and 🎯 guesses; 📏 shows the
// live range; 🧠 shows the log only; a wrong guess costs 🎫 1 and is marked; the end shows 🎫 / wrong / time, keeps a best per help
// level, ↻ starts again; game_plays mode 'h<n>' win 'w' score = 🎫; a bad number asks again; 320 px fits.
// V101.444 🎵 music (owner pick secret-c), as in liar-anim-qa / count-voice-qa: starts on the open (a tap), assets/sounds/secret-bgm.mp3,
// loops, 0.25, 0.08 while the ❓ voice reads (line after line), back to 0.25 after the last line / ⏹; the new 🔊/🔇 in the header stops it
// (kept as snSound, and the blips go quiet with it), 🔊 starts it again; the page hidden pauses it, ✕ closing the game stops it; the file
// is there; the headers still fit at 320 px. (🌐 rooms: secret-online-qa.cjs.)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off');   /* no season theme: 🎄 / 🎃 turn on by the date (music, photo hold) */ 
    for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snAnimSeen', 'ptAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');   /* V101.465 the step tutorial: sn-tutorial-qa — here the first open stays the tour, reached again through ❓ → 📄 Rules */
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; this.volume = 1; this.loop = false; if (/secret-bgm/.test(src)) window.__bgm = this; else window.__aud = this; };   /* the music is kept apart from __played */
    window.Audio.prototype.play = function () { this.paused = false; if (this !== window.__bgm) window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused && this !== window.__bgm) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => { document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important'); });

  // the doorway: the 5th tile in the games row; the first open = the tour, read aloud
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => x.textContent.replace(/\s+/g, '')));
  assert.equal(tiles.length, 23); assert.match(tiles[1], /🔢Secret/);
  await page.click('#u-games-row .u-game:nth-child(2)');
  const bgm = () => page.evaluate(() => window.__bgm && { src: window.__bgm.src, loop: window.__bgm.loop, paused: window.__bgm.paused, vol: window.__bgm.volume });
  assert.deepEqual(await bgm(), { src: 'assets/sounds/secret-bgm.mp3', loop: true, paused: false, vol: 0.25 }, 'the tap on the tile starts the music, loops at 0.25');
  assert.ok(await page.isVisible('#sn-tour'), 'first open = the tour'); assert.deepEqual(await page.evaluate(() => window.__played), [], 'V101.411 the tour opens silent');
  // V101.395 one page: 5 lines, ▸ Start, nothing to page through, no scrolling at 390 × 844; the voice walks the lines
  const one = () => page.evaluate(() => { const c = document.querySelector('#snModal .modal-content'), r = c.getBoundingClientRect(), rs = [...document.querySelectorAll('#sn-tour .sn-rule')]; return { rules: rs.length, now: rs.findIndex((x) => x.classList.contains('now')), paging: !!document.querySelector('#sn-tour .sn-dots, #sn-tour .sn-skip, #sn-tour .sn-pill'), start: document.getElementById('sn-tnext').textContent, fits: r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1, h: Math.round(r.height), gap: Math.round(document.getElementById('sn-tnext').getBoundingClientRect().top - rs[rs.length - 1].getBoundingClientRect().bottom), th: rs[0].querySelector('small').textContent, en: rs[0].querySelector('b').textContent }; });
  // V101.411 (owner: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): silent until 🔈 Listen; then the lines are read one after another
  const ear = () => page.$eval('#sn-voice', (b) => [b.textContent, b.getAttribute('aria-pressed'), /[\u0E00-\u0E7F]/.test(b.title) && /[\uAC00-\uD7AF]/.test(b.title)]);
  assert.deepEqual(await page.evaluate(() => [window.__played.length, document.querySelectorAll('#sn-tour .sn-rule.now').length]), [0, 0], 'the tour opens silent, no line framed');
  assert.deepEqual(await ear(), ['🔈 Listen', 'false', true], '🔈 Listen, Thai + Korean on hover');
  await page.click('#sn-voice');
  assert.deepEqual(await ear(), ['⏹ Stop', 'true', true]); assert.deepEqual(await page.evaluate(() => window.__played), ['secret-voice/t1.mp3'], '🔈 Listen reads from line 1');
  assert.equal((await bgm()).vol, 0.08, 'ducked under the voice');
  let t = await one();
  assert.deepEqual({ rules: t.rules, now: t.now, paging: t.paging, start: t.start, fits: t.fits }, { rules: 5, now: 0, paging: false, start: '▸ Start', fits: true }, 'one page: 5 lines, line 1 framed while it is read, ▸ Start, no scrolling ' + JSON.stringify(t));
  assert.ok(t.gap >= 0 && t.gap <= 16 && t.h < 560, 'no empty block: ▸ Start sits right under line 5 ' + JSON.stringify(t));
  assert.equal(t.en, 'The bot keeps a number from 1 to 100.'); assert.equal(t.th, '🤖 คิดเลขลับไว้ 1 ตัว · ตั้งแต่ 1 ถึง 100');
  for (let i = 1; i < 5; i++) { await page.evaluate(() => { window.__aud.paused = true; window.__aud.onended(); }); assert.equal((await one()).now, i, 'the end of line ' + i + ' starts line ' + (i + 1)); assert.equal((await bgm()).vol, 0.08, 'still ducked on line ' + (i + 1)); }
  await page.evaluate(() => { window.__aud.paused = true; window.__aud.onended(); });
  assert.equal((await one()).now, -1, 'after line 5 no line is framed'); assert.equal((await bgm()).vol, 0.25, 'the last line ended: back to 0.25');
  assert.deepEqual(await page.evaluate(() => window.__played), ['secret-voice/t1.mp3', 'secret-voice/t2.mp3', 'secret-voice/t3.mp3', 'secret-voice/t4.mp3', 'secret-voice/t5.mp3'], 't1…t5 once each, in order');
  await page.click('#sn-tnext');
  assert.ok(await page.isVisible('#sn-start'), '▸ Start → lobby'); assert.equal(await page.evaluate(() => localStorage.getItem('snTourSeen')), '1');
  await page.click('#sn-help'); await page.click('#sna-rules');   /* V101.465 ❓ = the step tutorial (paused); its 📄 Rules = this tour */ assert.equal((await one()).now, -1, '❓ → 📄 Rules opens silent again'); await page.click('#sn-voice'); assert.equal((await one()).now, 0, '🔈 Listen reads from line 1'); assert.equal((await bgm()).vol, 0.08); await page.click('#sn-voice'); assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]); assert.equal((await bgm()).vol, 0.25, '⏹ Stop: back to 0.25');
  assert.equal(await page.evaluate(() => localStorage.getItem('snVoice')), null, 'nothing is remembered'); assert.equal((await one()).now, -1, '⏹ Stop: no line framed');
  assert.deepEqual(await page.evaluate(() => window.__played.slice(5)), ['secret-voice/t1.mp3', 'stop'], '⏹ Stop stops the clip'); await page.evaluate(() => { window.__played = []; });
  await page.click('#sn-tnext');   /* ▸ Start: back to the step tutorial, still waiting */ assert.ok(await page.isVisible('#sna-start'), 'the tour closes back to the tutorial');
  await page.click('#sna-rules'); assert.deepEqual(await page.evaluate(() => window.__played), [], '📄 Rules opens silent'); assert.equal((await one()).now, -1);
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(await page.evaluate(() => { const b = document.getElementById('sn-tnext').getBoundingClientRect(), c = document.querySelector('#snModal .modal-content').getBoundingClientRect(); return b.top >= c.top && b.bottom <= c.bottom + 1 && b.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), '320 × 568: the lines scroll, ▸ Start stays in sight');
  await page.setViewportSize({ width: 390, height: 844 }); await page.click('#sn-tnext'); await page.click('#sna-skip');   /* out of the tutorial, to the lobby */
  for (const f of [1, 2, 3, 4, 5]) { const b = fs.statSync('public/secret-voice/t' + f + '.mp3').size; assert.ok(b > 20000 && b < 100000, 't' + f + ' ' + b); }

  // truth table: every question over 2000 random pairs, checked against plain arithmetic
  const truth = await page.evaluate(() => {
    const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
    const want = { gt: (n, a) => n > a, even: (n) => n % 2 === 0, div3: (n) => n % 3 === 0, prime: isPrime, unit: (n, a) => n % 10 === a, range: (n, a, b) => n >= Math.min(a, b) && n <= Math.max(a, b) };
    const bad = [];
    for (let k = 0; k < 2000; k++) { const n = 1 + Math.floor(Math.random() * 100), a = Math.floor(Math.random() * 101), b = 1 + Math.floor(Math.random() * 100); SN._qs.forEach((q) => { if (q[3](n, a, b) !== want[q[0]](n, a, b)) bad.push(q[0] + ' ' + n + ' ' + a + ' ' + b); }); }
    // the live set never drops the secret over 300 random games of 8 questions
    for (let k = 0; k < 300; k++) { SN.start(); const g = SN._g(); for (let i = 0; i < 8; i++) { const q = SN._qs[Math.floor(Math.random() * SN._qs.length)]; const a = q[0] === 'unit' ? Math.floor(Math.random() * 10) : 1 + Math.floor(Math.random() * 100), b = 1 + Math.floor(Math.random() * 100); g.log.push({ id: q[0], a, b, ans: q[3](g.n, a, b), txt: '' }); } if (SN._live().indexOf(g.n) < 0) bad.push('live lost ' + g.n); }
    SN.lobby(); return bad.slice(0, 5);
  });
  assert.deepEqual(truth, []);

  // 🟩 a game by taps: ask > 50, even, then guess wrong once and right
  await page.evaluate(() => { SN._rng(() => 0.415); });   // the secret = 42
  await page.click('#sn-h1'); await page.click('#sn-start');
  assert.equal(await page.evaluate(() => SN._g().n), 42);
  await page.click('[data-q="gt"]'); await page.fill('#sn-a', '50'); await page.click('#sn-ask');
  await page.click('[data-q="even"]');
  assert.match(await page.textContent('#sn-log'), /2 · Even\?✓ Yes.*1 · > 50\?✗ No/);
  // V101.385 a question with no number once: its chip shows the answer and is off; the same numbered question costs nothing
  assert.ok(await page.$eval('[data-q="even"]', (b) => b.disabled && b.classList.contains('done') && /Even\? ✓/.test(b.textContent)), 'Even? asked: chip shows ✓ and is off');
  await page.click('[data-q="gt"]'); await page.fill('#sn-a', '50'); await page.click('#sn-ask');
  assert.equal(await page.textContent('#sn-toast'), 'Already asked'); assert.equal(await page.textContent('#sn-used'), '🎫 2', 'the same question is not charged');
  assert.match(await page.textContent('#sn-left'), /^25/); assert.equal(await page.$eval('#sn-left b', (b) => b.style.width), '25%', 'the count is a mini bar beside 🎫');
  assert.ok(await page.$eval('#sn-left', (e) => !!e.closest('.sn-top')), 'in the header');
  assert.ok(await page.$eval('[data-n="51"]', (b) => b.classList.contains('out')) && await page.$eval('[data-n="41"]', (b) => b.classList.contains('out')), 'odd and > 50 crossed out');
  await page.click('[data-n="40"]');
  assert.match(await page.textContent('#sn-toast'), /✗ Not 40 · 🎫 \+1/); assert.ok(await page.$eval('[data-n="40"]', (b) => b.disabled && b.classList.contains('bad') && b.classList.contains('flash')), 'the wrong cell flashes');
  assert.ok(await page.$eval('#sn-toast', (t) => t.compareDocumentPosition(document.getElementById('sn-grid')) & Node.DOCUMENT_POSITION_FOLLOWING), 'the line sits above the grid');
  assert.equal(await page.textContent('#sn-used'), '🎫 3');
  await page.click('[data-q="gt"]'); await page.fill('#sn-a', '500'); await page.click('#sn-ask');
  assert.match(await page.textContent('#sn-toast'), /Enter 1–100/); assert.equal(await page.textContent('#sn-used'), '🎫 3', 'a bad number costs nothing');
  const logs = []; await page.exposeFunction('__log', (x) => logs.push(x));
  await page.evaluate(() => { const s = GameLog.see; GameLog.see = function (gm, st) { if (st && st.done) window.__log({ gm, mode: st.mode, win: st.win, score: st.score }); return s.apply(this, arguments); }; });
  await page.click('[data-n="42"]');
  assert.equal(await page.textContent('#sn-final'), '🎯 42'); assert.match(await page.textContent('#sn-stats'), /^3🎫 used1wrong/);
  assert.match(await page.textContent('#sn-best'), /🏅 New best · 3 🎫/); assert.equal(await page.evaluate(() => localStorage.getItem('snBest_h1')), '3');
  assert.ok(await page.$('#snModal .sn-conf i'), 'confetti on a new best'); assert.doesNotMatch(await page.textContent('#snModal'), /≈|halv/i, 'no tip on how to play');
  assert.ok(await page.isVisible('#sn-share'), '📤 Share');
  assert.deepEqual(logs[0], { gm: 'secret', mode: 'h1', win: 'w', score: '3' });

  // ✏️ crosses only what you tap
  await page.evaluate(() => { SN.lobby(); SN.help(2); SN.start(); });
  await page.click('[data-q="even"]');
  assert.equal(await page.$$eval('#sn-grid .out', (e) => e.length), 0, '✏️: the app crosses nothing');
  await page.click('#sn-cross'); await page.click('[data-n="7"]');
  assert.ok(await page.$eval('[data-n="7"]', (b) => b.classList.contains('out')), 'my cross'); assert.equal(await page.evaluate(() => SN._g().end), false, 'a cross is not a guess');
  await page.click('[data-n="7"]'); assert.ok(!(await page.$eval('[data-n="7"]', (b) => b.classList.contains('out'))), 'tap again uncrosses');
  await page.click('#sn-aim'); await page.click('[data-n="42"]'); assert.ok(await page.isVisible('#sn-final'), '🎯 guesses');
  // 📏 the range; 🧠 the log only
  await page.evaluate(() => { SN.lobby(); SN.help(3); SN.start(); });
  await page.click('[data-q="range"]'); await page.fill('#sn-a', '30'); await page.fill('#sn-b', '60'); await page.click('#sn-ask');
  assert.equal(await page.textContent('#sn-range'), '30–60'); assert.equal(!!(await page.$('#sn-grid')), false, '📏 no board');
  await page.fill('#sn-g', '42'); await page.click('#sn-guess'); assert.ok(await page.isVisible('#sn-final'));
  await page.evaluate(() => { SN.lobby(); SN.help(4); SN.start(); });
  assert.equal(!!(await page.$('#sn-grid')), false); assert.equal(!!(await page.$('#sn-bar')), false, '🧠 no help');
  for (const [q, v] of [['gt', 10], ['gt', 20], ['gt', 30], ['gt', 40]]) { await page.click('[data-q="' + q + '"]'); await page.fill('#sn-a', String(v)); await page.click('#sn-ask'); }
  assert.equal(await page.$$eval('#sn-log > div', (d) => d.length), 3, 'the log shows the last 3'); assert.equal(await page.textContent('#sn-more'), '+1 more ▾');
  await page.click('#sn-more'); assert.equal(await page.$$eval('#sn-log > div', (d) => d.length), 4); await page.click('#sn-more');
  // best per level shown in the lobby; ↻
  await page.evaluate(() => SN.lobby()); assert.match(await page.textContent('#sn-h1'), /🟩 Auto · 3🎫/);
  assert.doesNotMatch(await page.textContent('#snModal'), /[\u0E00-\u0E7F]/, 'the lobby is English');
  // 320 px
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = () => page.$eval('#snModal .modal-content', (e) => e.scrollWidth <= e.clientWidth + 1);
  assert.ok(await fits(), 'lobby 320'); await page.evaluate(() => { SN.help(1); SN.start(); SN.pick('range'); }); assert.ok(await fits(), 'board + two boxes 320');
  // 🎵 🔊 / 🔇 in the header (Secret number had no sound switch of its own): every header fits at 320 px with it
  const top = () => page.evaluate(() => { const t = document.querySelector('#snModal .sn-top'); return !!t.querySelector('#sn-snd') && t.scrollWidth <= t.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
  assert.ok(await top(), '320 px: the 🟩 play header fits with 🔊');
  for (const h of [2, 3, 4]) { await page.evaluate((h) => { SN.lobby(); SN.help(h); SN.start(); }, h); assert.ok(await top(), '320 px: the help ' + h + ' header fits'); }
  await page.evaluate(() => { const g = SN._g(); SN.cell(g.n); }); assert.ok(await page.isVisible('#sn-final')); assert.ok(await top(), '320 px: the end header fits');
  await page.evaluate(() => SN.lobby()); assert.ok(await top(), '320 px: the lobby header fits');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.deepEqual(await page.evaluate(() => SN._music()), { on: true, vol: 0.25, loop: true, src: 'assets/sounds/secret-bgm.mp3' }, 'SN._music()');
  assert.deepEqual(await page.$eval('#sn-snd', (b) => [b.textContent, b.getAttribute('aria-pressed')]), ['🔊', 'true']);
  await page.click('#sn-snd'); assert.equal((await bgm()).paused, true, '🔇 stops the music');
  assert.deepEqual([await page.evaluate(() => localStorage.getItem('snSound')), await page.textContent('#sn-snd')], ['off', '🔇']);
  const k0 = await page.evaluate(() => BWSound.log.length); await page.evaluate(() => { SN.help(4); SN.start(); SN.pick('even'); });
  assert.equal(await page.evaluate(() => BWSound.log.length), k0, '🔇 quiets the blips too');
  await page.evaluate(() => { SN.close(); secretOpen(); }); assert.equal((await bgm()).paused, true, '🔇 is kept: the next open stays quiet');
  await page.click('#sn-snd'); assert.equal((await bgm()).paused, false, '🔊 starts it again');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, false, 'and it comes back');
  await page.evaluate(() => SN.close()); assert.equal((await bgm()).paused, true, '✕ closing the game stops it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'and the page coming back does not start it while the game is closed');
  assert.ok(fs.statSync('public/assets/sounds/secret-bgm.mp3').size > 50000, 'the music file is there');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('secret-qa: OK — 5th games tile, one-page tour, t1…t5 read line after line (🔇 kept), ▸ Start in sight at 320 × 568, every question true over 2000 pairs, the secret never crossed out, 🟩 auto-cross + tap guess, ✏️ own crosses, 📏 range, 🧠 log only, wrong guess 🎫 +1, best per level, log h<n> w, 320 px; music secret-bgm loops at 0.25, 0.08 under the voice, the new 🔇 (snSound, kept, quiets the blips) / 🔊 / hidden / close');
})().catch((e) => { console.error(e); process.exit(1); });
