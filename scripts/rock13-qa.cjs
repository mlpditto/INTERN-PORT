// V101.382 🪨 Carry 13 · ฝึกกับ 🤖 (owner 2026-11-27, docs/MIND-GAMES-PLAN.md §8, pick A3 mockup-rock13/) on the REAL index.html,
// 390×844. Proves: the 6th tile opens it; the first open shows the ONE-page tour of the rules (V101.396, owner pick B: 5 lines, the carriers picture under line 1, no Next, no empty block) read aloud line after line (t1…t5, the line being read framed), ❓ replays, 🔊/🔇 kept;
// the lobby (V101.397 pick A: face on the title row, one EN rules line, 👥 3–7 + 🔁 7 │ 14 in one rail, ▸ Start) is remembered; a round: ▸ ส่ง waits for a card + a chip, used ones grey out, the bots
// place in the queue's order, at your turn ▸ วาง shows what it does (💥 when it takes stones), ⏭ Pass shows only when allowed,
// 🌈 asks you to tap a carrier; the carriers hold cube stones; a full 7-round game ends with a ranking where everyone's 🪨 matches
// the rules; game_plays game 'rock13' mode 'bot' with win and score; 320 px fits.
// V101.444 🎵 music (owner pick rock13-c), as in liar-anim-qa / count-voice-qa: starts on the open (a tap), assets/sounds/rock13-bgm.mp3,
// loops, 0.25, 0.08 while the ❓ voice reads; it plays all game long and (owner-approved plan) ducks to 0.08 while rock13-sound.js's own
// 13 s music box + heartbeat plays on your turn, back to 0.25 when the box stops (checked at every step of a whole game, and at the end);
// the box itself is unchanged (music+ / music- as before); the one 🔇 (r13Sound) stops the cues, the box and the music, kept; 🔊 brings
// them back; the page hidden pauses it, ✕ closing the game stops it; the file is there.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off');   /* no season theme: 🎄 / 🎃 turn on by the date (music, photo hold) */ 
    for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13AnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; this.volume = 1; this.loop = false; if (/rock13-bgm/.test(src)) window.__bgm = this; else window.__aud = this; };   /* the music is kept apart from __played */
    window.Audio.prototype.play = function () { this.paused = false; if (this !== window.__bgm) window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused && this !== window.__bgm) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.__logs = []; const see = GameLog.see; GameLog.see = function (gm, s) { window.__logs.push(Object.assign({ g: gm }, s)); return see.apply(this, arguments); };
  });

  // the doorway: the 4th tile (LV order); the first open = the tour, read aloud
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => x.textContent.replace(/\s+/g, '')));
  assert.equal(tiles.length, 23); assert.match(tiles[3], /🪨Carry13/);
  await page.click('#u-games-row .u-game:nth-child(4)');
  const bgm = () => page.evaluate(() => window.__bgm && { src: window.__bgm.src, loop: window.__bgm.loop, paused: window.__bgm.paused, vol: window.__bgm.volume, box: R13Sound.playing });
  assert.deepEqual(await bgm(), { src: 'assets/sounds/rock13-bgm.mp3', loop: true, paused: false, vol: 0.25, box: false }, 'the tap on the tile starts the music, loops at 0.25 (no music box in the tour)');
  assert.ok(await page.isVisible('#r13-tour'), 'first open = the tour'); assert.deepEqual(await page.evaluate(() => window.__played), [], 'V101.411 the tour opens silent');
  // V101.396 one page: 5 lines (English, the Thai line under it), the carriers picture under line 1 only, ▸ Start, no paging, no scrolling at 390 × 844
  const one = () => page.evaluate(() => { const c = document.querySelector('#r13Modal .modal-content'), r = c.getBoundingClientRect(), rs = [...document.querySelectorAll('#r13-tour .r13-rule')]; return { rules: rs.length, now: rs.findIndex((x) => x.classList.contains('now')), paging: !!document.querySelector('#r13-tour .r13-dots, #r13-tour .r13-skip, #r13-tour .r13-pill'), start: document.getElementById('r13-tnext').textContent, head: document.querySelector('#r13-tour h3').textContent, fits: r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1, h: Math.round(r.height), gap: Math.round(document.getElementById('r13-tnext').getBoundingClientRect().top - rs[rs.length - 1].getBoundingClientRect().bottom), pics: rs.map((x) => x.querySelectorAll('.r13-pic .r13-c').length), sums: [...rs[0].querySelectorAll('.r13-sum')].map((x) => x.textContent), sumLines: [...rs[0].querySelectorAll('.r13-sum')].map((x) => Math.round(x.getBoundingClientRect().height / parseFloat(getComputedStyle(x.querySelector('b')).fontSize))), en: rs.map((x) => x.querySelector(':scope > div > b').textContent), th: rs[0].querySelector(':scope > div > small').textContent }; });
  // V101.411 (owner: "tutorial ไม่ auto play ทันที ให้ user กด หากต้องการฟัง"): silent until 🔈 Listen; then the lines are read one after another
  const ear = () => page.$eval('#r13-voice', (b) => [b.textContent, b.getAttribute('aria-pressed'), /[\u0E00-\u0E7F]/.test(b.title) && /[\uAC00-\uD7AF]/.test(b.title)]);
  assert.deepEqual(await page.evaluate(() => [window.__played.length, document.querySelectorAll('#r13-tour .r13-rule.now').length]), [0, 0], 'the tour opens silent, no line framed');
  assert.deepEqual(await ear(), ['🔈 Listen', 'false', true], '🔈 Listen, Thai + Korean on hover');
  await page.click('#r13-voice');
  assert.deepEqual(await ear(), ['⏹ Stop', 'true', true]); assert.deepEqual(await page.evaluate(() => window.__played), ['rock13-voice/t1.mp3'], '🔈 Listen reads from line 1');
  assert.equal((await bgm()).vol, 0.08, 'ducked under the voice');
  let t = await one();
  assert.deepEqual({ rules: t.rules, now: t.now, paging: t.paging, start: t.start, head: t.head, fits: t.fits }, { rules: 5, now: 0, paging: false, start: '▸ Start', head: '🪨 Carry 13', fits: true }, 'one page: 5 lines, line 1 framed while it is read, English head + ▸ Start, no scrolling ' + JSON.stringify(t));
  assert.ok(t.gap >= 0 && t.gap <= 16 && t.h < 660, 'no empty block: ▸ Start sits right under line 5 ' + JSON.stringify({ gap: t.gap, h: t.h }));
  assert.deepEqual(t.pics, [3, 0, 0, 0, 0], 'the 3 carriers under line 1 only'); assert.deepEqual(t.sums, ['8/13', '11/13', '2/13']); assert.ok(t.sumLines.every((n) => n <= 1), 'each weight stays on one line ' + t.sumLines);
  assert.equal(t.en[0], '3 carriers — never let one reach 13.'); assert.equal(t.th, 'คน 3 คนแบกกระดานหิน 🔴🟢🔵 · ห้ามให้ใครแบกถึง 13');
  assert.ok(!(await page.textContent('#r13-tcap')).match(/เคล็ด|กับดัก|ควร|เก็บไว้/), 'the tour teaches rules only, no tactics');
  for (let i = 1; i < 5; i++) { await page.evaluate(() => { window.__aud.paused = true; window.__aud.onended(); }); assert.equal((await one()).now, i, 'the end of line ' + i + ' starts line ' + (i + 1)); }
  assert.equal((await bgm()).vol, 0.08, 'still ducked on line 5');
  await page.evaluate(() => { window.__aud.paused = true; window.__aud.onended(); }); assert.equal((await one()).now, -1, 'after line 5 no line is framed'); assert.equal((await bgm()).vol, 0.25, 'the last line ended: back to 0.25');
  assert.deepEqual(await page.evaluate(() => window.__played), ['rock13-voice/t1.mp3', 'rock13-voice/t2.mp3', 'rock13-voice/t3.mp3', 'rock13-voice/t4.mp3', 'rock13-voice/t5.mp3'], 't1…t5 once each, in order');
  await page.click('#r13-tnext');
  assert.ok(await page.isVisible('#r13-start')); assert.equal(await page.evaluate(() => localStorage.getItem('r13TourSeen')), '1');
  await page.click('#r13-help'); await page.click('#r13a-rules');   /* V101.503 ❓ = step tutorial; 📄 Rules = this one-page tour */ assert.equal((await one()).now, -1, '❓ → 📄 Rules opens silent again'); await page.click('#r13-voice'); assert.equal((await one()).now, 0, '🔈 Listen reads from line 1'); assert.equal((await bgm()).vol, 0.08); await page.click('#r13-voice'); assert.equal((await bgm()).vol, 0.25, '⏹ Stop: back to 0.25'); assert.deepEqual(await ear(), ['🔈 Listen', 'false', true]); assert.equal(await page.evaluate(() => localStorage.getItem('r13Voice')), null, 'nothing is remembered'); assert.equal((await one()).now, -1, '⏹ Stop: no line framed');
  assert.deepEqual(await page.evaluate(() => window.__played.slice(5)), ['rock13-voice/t1.mp3', 'stop'], '⏹ Stop stops the clip');
  await page.evaluate(() => { window.__played = []; }); await page.click('#r13-tnext'); assert.ok(await page.isVisible('#r13a-start'), '▸ Start returns to the step tutorial'); await page.click('#r13a-rules'); assert.deepEqual(await page.evaluate(() => window.__played), [], '📄 Rules opens silent');
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(await page.evaluate(() => { const b = document.getElementById('r13-tnext').getBoundingClientRect(), c = document.querySelector('#r13Modal .modal-content').getBoundingClientRect(); return b.top >= c.top && b.bottom <= c.bottom + 1 && b.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), '320 × 568: the lines scroll, ▸ Start stays in sight');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { R13.tourEnd(); if (window.R13Anim) R13Anim.stop(); });

  // the lobby rails
  await page.click('#r13-n4'); await page.click('#r13-r7');
  assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('r13Cfg'))), { n: 4, rounds: 7 });
  // V101.397 lean lobby (owner pick A): face on the title row, one EN rules line, 👥 + 🔁 chips in one rail with each emoji once, no "คุณ + 🤖 n", ▸ Start
  const lobby = await page.$eval('#r13Modal .r13', (r) => ({ face: !!r.querySelector('.r13-top #pxa-face .pxa svg'), row: !!r.querySelector('#pxa-row'), note: r.querySelector('.r13-note').textContent, lbl: [...r.querySelectorAll('.r13-one .r13-lbl')].map((x) => x.textContent), n4: r.querySelector('#r13-n4').title, r7: r.querySelector('#r13-r7').title + '|' + r.querySelector('#r13-r7').textContent, start: r.querySelector('#r13-start').textContent, mode: [...r.querySelectorAll('[aria-label="Mode"] button')].map((b) => b.textContent), txt: r.textContent }));
  assert.deepEqual([lobby.face, lobby.row, lobby.note, lobby.lbl, lobby.n4, lobby.r7, lobby.start, lobby.mode], [true, false, '🔴🟢🔵 never reach 13 · 🪨 fewest wins', ['👥', '🔁'], 'You + 🤖 3', '7 rounds|7', '▸ Start', ['🤖 Practice', '🌐 Friends']], JSON.stringify(lobby));
  assert.ok(!/คุณ \+|your face|รอบ|เริ่ม/.test(lobby.txt), 'each number once, EN only: ' + lobby.txt);

  // play: seeded bots, no waiting
  await page.evaluate(() => { let s = 11; R13._rng(() => ((s = (s * 16807) % 2147483647) / 2147483647)); R13._speed(5); });
  await page.click('#r13-start');
  assert.equal(await page.evaluate(() => R13Sound.playing), true, 'your pick = your turn: the soft loop plays');
  assert.deepEqual(await bgm(), { src: 'assets/sounds/rock13-bgm.mp3', loop: true, paused: false, vol: 0.08, box: true }, 'the music box plays: the music goes on under it at 0.08');
  // at every step of the game: on, and 0.08 exactly while the box plays, 0.25 while it does not
  const seen = { box: 0, open: 0 }, mix = async () => { const b = await bgm(); assert.ok(!b.paused, 'the music plays all game long'); assert.equal(b.vol, b.box ? 0.08 : 0.25, 'box ' + b.box + ' → ' + b.vol); seen[b.box ? 'box' : 'open']++; };
  assert.equal(await page.$$eval('#r13Modal svg', (e) => e.length), 3, 'three carriers');
  assert.ok(await page.$eval('#r13-send', (b) => b.disabled), '▸ ส่ง waits for a card and a chip');
  let sawTurn = 0, sawPass = 0, sawRainbow = 0, sawBoom = 0;
  for (let guard = 0; guard < 200; guard++) {
    const st = await page.evaluate(() => { const g = R13._g(); return { phase: g.phase, turn: Rock13Rules.turn(g), round: g.round }; });
    await mix();
    if (st.phase === 'end') break;
    if (st.phase === 'submit') {
      const pick = await page.evaluate(() => { const p = R13._g().players[0]; return { card: p.cards[0], chip: ['w', 'r', 'g', 'b'].find((c) => p.chips[c] > 0) }; });
      await page.click('[data-card="' + pick.card + '"]'); await page.click('[data-chip="' + pick.chip + '"]');
      assert.match(await page.textContent('#r13-send'), new RegExp('ส่ง ' + pick.card));
      await page.click('#r13-send');
      if (st.round === 1) assert.ok(await page.isVisible('#r13-q'), 'the queue shows after the reveal');
      continue;
    }
    if (st.turn !== 0) { await page.evaluate(() => R13._speed(400)); await page.waitForTimeout(150); await mix(); await page.evaluate(() => R13._speed(5)); await page.waitForFunction(() => { const g = R13._g(); return g.phase !== 'place' || Rock13Rules.turn(g) === 0; }, null, { timeout: 5000 }); continue; }
    sawTurn++;
    const can = await page.evaluate(() => Rock13Rules.canPass(R13._g(), 0));
    assert.equal(!!(await page.$('#r13-pass')), can, '⏭ only when allowed');
    if (can) sawPass++;
    const chip = await page.evaluate(() => R13._g().subs[0].chip);
    if (chip === 'w') {
      sawRainbow++; assert.match(await page.textContent('#r13-turn'), /แตะคนแบก/); assert.ok(await page.$('#r13-st-r.pick'));
      await page.click('#r13-st-b');
    } else {
      const t = await page.textContent('#r13-put'), pv = await page.evaluate(() => { const g = R13._g(); return Rock13Rules.preview(g, 0, g.subs[0].chip); });
      // V101.390 Greek C: the outcome lives in the button, red on 💥
      assert.equal(t, '▸ วาง ' + (pv.take ? '💥 🪨' + pv.take : '→ ' + pv.total), 'the button says what placing does');
      assert.equal(await page.$eval('#r13-put', (b) => b.classList.contains('hit')), !!pv.take); if (pv.take) sawBoom++;
      if (can && sawPass === 1) { await page.click('#r13-pass'); continue; }
      await page.click('#r13-put');
    }
  }
  await page.waitForSelector('#r13-final');
  const snd = await page.evaluate(() => R13Sound.log.join(' '));
  for (const k of ['music+', 'music-', 'put', 'pass', 'turn']) assert.ok(snd.split(' ').includes(k), 'sound cue ' + k + ': ' + snd.slice(0, 200));
  assert.ok(/(win|lose)/.test(snd.split(' ').slice(-3).join(' ')), 'the end has its sound'); assert.equal(await page.evaluate(() => R13Sound.playing), false, 'the loop stops at the end');
  assert.deepEqual(await bgm(), { src: 'assets/sounds/rock13-bgm.mp3', loop: true, paused: false, vol: 0.25, box: false }, 'the box stopped at the end: the music comes back to 0.25 and goes on');
  assert.ok(seen.box > 0 && seen.open > 0, 'saw both: under the box and on its own ' + JSON.stringify(seen));
  const g = await page.evaluate(() => R13._g());
  assert.equal(g.phase, 'end'); assert.equal(g.round, 7);
  const rows = await page.$$eval('#r13-rank div', (d) => d.map((x) => x.textContent));
  assert.equal(rows.length, 4); rows.forEach((r) => assert.match(r, /🪨 \d+/));
  const log = await page.evaluate(() => window.__logs.filter((x) => x.g === 'rock13' && x.done).slice(-1)[0]);
  assert.equal(log.mode, 'bot'); assert.equal(log.score, String(g.players[0].pen)); assert.ok(['w', 'l'].includes(log.win));
  assert.ok(sawTurn >= 7 && sawRainbow >= 1 && sawPass >= 1, 'played my turns, 🌈 and ⏭ ' + JSON.stringify({ sawTurn, sawRainbow, sawPass, sawBoom }));
  await page.screenshot({ path: process.env.R13_SHOT || path.join(require('node:os').tmpdir(), 'r13-end.png') });
  // V101.390 🏛 Greek C: "n left" under each carrier (no stone count), a new stone drops in once, 💥 the old stones tumble off once
  const fx = await page.evaluate(() => {
    const R = Rock13Rules, G = R.create([{ id: 'a', name: 'a' }, { id: 'b', name: 'b' }, { id: 'c', name: 'c' }], 7, 0);
    G.stands = { r: [3, 1], g: [5, 4], b: [6, 2, 4] };
    R13._stands(G); const a = R13._stands(G);
    G.stands.g.push(0); const b = R13._stands(G); const c = R13._stands(G);
    G.stands.b = [3]; G.log.push({ take: 3 }); const d = R13._stands(G);
    const box = document.createElement('div'); box.innerHTML = a;
    return { left: [...box.querySelectorAll('.r13-left')].map((x) => x.textContent + '|' + x.className), count: /🪨<\/small>/.test(a), a: /r13-drop|r13-fall/.test(a), b: (b.match(/r13-drop/g) || []).length, c: /r13-drop|r13-fall/.test(c), d: (d.match(/r13-fall/g) || []).length };
  });
  assert.deepEqual(fx, { left: ['9 left|r13-left', '4 left|r13-left w', '⚠ 1 left|r13-left h'], count: false, a: false, b: 1, c: false, d: 3 }, 'Greek C tags + effects play once');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rm = await page.evaluate(() => { const m = document.querySelector('#r13Modal .modal-content'), d = document.createElement('div'); d.innerHTML = '<svg><g class="r13-fall"></g><g class="r13-drop"></g></svg>'; m.appendChild(d); const r = [getComputedStyle(d.querySelector('.r13-fall')).display, getComputedStyle(d.querySelector('.r13-drop')).animationName]; d.remove(); return r; });
  assert.deepEqual(rm, ['none', 'none'], 'reduced motion: no drop, no fall');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.click('#r13-again'); assert.ok(await page.isVisible('#r13-send'), '↻ starts again');
  await page.click('#r13-snd'); assert.equal(await page.evaluate(() => [localStorage.getItem('r13Sound'), R13Sound.playing].join()), 'off,false', '🔇 stops the loop and is kept');
  assert.equal((await bgm()).paused, true, 'the same 🔇 stops the music too');
  const k0 = await page.evaluate(() => R13Sound.log.length); await page.evaluate(() => R13._render());
  assert.deepEqual([await page.evaluate((k) => R13Sound.log.slice(k), k0), (await bgm()).paused], [[], true], '🔇: a new screen brings back neither the box nor the music');
  await page.evaluate(() => { R13.close(); rock13Open(); }); assert.equal((await bgm()).paused, true, '🔇 is kept: the next open stays quiet'); await page.evaluate(() => R13.start());
  assert.equal(await page.textContent('#r13-snd'), '🔇'); await page.click('#r13-snd'); assert.equal(await page.evaluate(() => R13Sound.playing), true);
  assert.deepEqual(await bgm(), { src: 'assets/sounds/rock13-bgm.mp3', loop: true, paused: false, vol: 0.08, box: true }, '🔊 brings back the box and the music under it at 0.08');
  assert.deepEqual(await page.evaluate(() => R13._music()), { on: true, vol: 0.08, loop: true, src: 'assets/sounds/rock13-bgm.mp3' }, 'R13._music()');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'the page hidden pauses it');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.deepEqual([(await bgm()).paused, (await bgm()).vol], [false, 0.08], 'and it comes back, still under the box');
  await page.evaluate(() => R13.lobby()); assert.deepEqual(await bgm(), { src: 'assets/sounds/rock13-bgm.mp3', loop: true, paused: false, vol: 0.25, box: false }, '⬅ to the lobby: the box stops, the music is back to 0.25');
  await page.evaluate(() => R13.close()); assert.deepEqual([(await bgm()).paused, await page.evaluate(() => R13Sound.playing)], [true, false], '✕ closing the game stops both');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await bgm()).paused, true, 'and the page coming back does not start it while the game is closed');
  assert.ok(fs.statSync('public/assets/sounds/rock13-bgm.mp3').size > 50000, 'the music file is there');
  await page.evaluate(() => { rock13Open(); R13.start(); });

  // 320 px
  await page.setViewportSize({ width: 320, height: 640 });
  assert.ok(await page.$eval('#r13Modal .modal-content', (e) => e.scrollWidth <= e.clientWidth + 1), '320 px fits');
  assert.ok(await page.$eval('#u-games-row', (r) => [...r.children].every((b) => b.getBoundingClientRect().right <= r.getBoundingClientRect().right + 1)), 'the 6 tiles fit 320 px');
  // V101.501 (review 2026-12-09: 320 px, Start → 1 + 🔴 → send → my placing turn: the ✕ and the queue ran past the box): on my turn
  // with 5 and 7 players, the header (🔊 ❓ ✕) stays inside the box, the queue wraps — every name, "now" (me) included, in sight, no
  // hidden side-scroll — and nothing goes sideways; at 390 too
  for (const n of [5, 7]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate((n) => { let x = 7; R13._rng(() => { x = (x * 9301 + 49297) % 233280; return x / 233280; }); R13.close(); rock13Open(); R13.set('n', n); R13.start(); const g = R13._g(); R13.card(g.players[0].cards.indexOf(1) >= 0 ? 1 : g.players[0].cards[0]); R13.chip('r'); R13._speed(5); R13.send(); }, n);
    await page.waitForFunction(() => { const g = R13._g(); return g.phase === 'place' && Rock13Rules.turn(g) === 0; }, null, { timeout: 20000 });
    for (const [w, h] of [[320, 568], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      const f = await page.evaluate(() => {
        const c = document.querySelector('#r13Modal .modal-content'), cr = c.getBoundingClientRect(), right = cr.right - parseFloat(getComputedStyle(c).paddingRight) + 1, q = document.getElementById('r13-q');
        const top = document.querySelector('#r13Modal .r13-top'), qr = q.getBoundingClientRect();
        return { side: c.scrollWidth <= c.clientWidth + 1, head: top.scrollWidth <= top.clientWidth + 1 && [...top.children].every((e) => e.getBoundingClientRect().right <= right), x: document.querySelector('#r13Modal .r13-top [aria-label="Close"]').getBoundingClientRect().right <= right,
          q: q.scrollWidth <= q.clientWidth + 1 && [...q.children].every((e) => e.getBoundingClientRect().left >= qr.left - 1 && e.getBoundingClientRect().right <= qr.right + 1), now: !!q.querySelector('.now') && /คุณ/.test(q.querySelector('.now').textContent) };
      });
      assert.deepEqual(f, { side: true, head: true, x: true, q: true, now: true }, n + ' players, ' + w + ' px, my placing turn: header + queue inside the box ' + JSON.stringify(f));
    }
  }
  await page.setViewportSize({ width: 320, height: 640 });
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('rock13-qa: OK — 6th tile; one-page rules tour (5 lines + the carriers picture, no tactics) read line after line, ❓ + 🔇 kept, ▸ Start in sight at 320 × 568; 👥 3–7 + 7│14 remembered; ▸ ส่ง needs card + chip; bots place in queue order; ▸ วาง says the new weight / 💥; ⏭ only when allowed; 🌈 taps a carrier; 7 rounds to a ranking; logged rock13 bot; the A2 loop only on your turn, cues put/fall/pass/turn/end, 🔇 kept; music rock13-bgm all game long at 0.25, 0.08 under the voice and under the music box, the one 🔇 (r13Sound) / 🔊 / hidden / close; 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
