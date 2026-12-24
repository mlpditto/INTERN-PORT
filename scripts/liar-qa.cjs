// V101.422 🃏 Liar's Ledger · practice (owner 2026-12-01, docs/NEXT-GAMES-PLAN.md §9–10, screen pick A = the claim card, my 3 cards,
// − N ＋, ⬆ Raise │ 🤥 Liar!) on the REAL index.html, 390×844. Proves: the 10th tile (phone row 3 + 3 + 3 + 1; the PC 🎮 Games tile and
// 🎮 menu open it too), English first, Thai + Korean + 👥 on hover, 👥 6 friends badge (V101.428 room), locked until LV.6; the first open shows the
// ONE-page tour (5 lines), silent until 🔈 Listen, then read line after line (liar-voice/t1…t5, files present); 👥 2–6 and 🥄 1–3 are
// remembered; my turn: the seats with ❤, the claim card, my 3 cards, − / ＋ between the lowest I may say and the top, ⬆ Raise, 🤥 Liar
// (only on a claim); the bots answer; a call shows every hand, the total, who told the truth, who loses a ❤; out of time = +1 (⏱ in the
// talk line); the game ends with a ranking and ⬅ Players + ↻ Play again on one row; out → ⏩ Skip to the end; 🏆 won X of Y; game_plays
// game 'liar' mode '<seats>p-l<level>' with one entry a round; 6 seats fit 320 px wide; no page errors.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

for (let i = 1; i <= 5; i++) assert.ok(fs.existsSync(path.resolve('public/liar-voice/t' + i + '.mp3')), 'liar-voice/t' + i + '.mp3 is there');
const html = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
for (const f of ['liar-rules.js', 'liar.js']) assert.ok(html.includes('<script src="' + f + '?v=V'), f + ' is loaded with a version');
assert.ok(/'sealed', 'liar'(, 'grid')?(, 'house')?(, 'escape')?(, 'party')?(, 'signal')?(, 'mosaic')?(, 'tide')?(, 'fume')?(, 'karaoke')?(, 'snap')?\]/.test(fs.readFileSync(path.resolve('firestore.rules'), 'utf8')), 'firestore.rules lets game_plays take game liar');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('intern_theme', 'off');
    for (const k of ['gamesRowOpen', 'internGuideSeen', 'journalTourSeen', 'cerealTourSeen', 'wolfTourSeen', 'countTourSeen', 'bwTourSeen', 'snTourSeen', 'snAnimSeen', 'ptAnimSeen', 'r13TourSeen', 'spotTourSeen', 'mmTourSeen', 'sbTourSeen', 'llAnimSeen']) localStorage.setItem(k, '1'); localStorage.setItem('wolfCoachSeen', 'all');
    localStorage.setItem('llSound', 'off');
    window.__played = []; window.Audio = function (src) { this.src = src; this.paused = true; window.__aud = this; };
    window.Audio.prototype.play = function () { this.paused = false; window.__played.push(this.src); return Promise.resolve(); };
    window.Audio.prototype.pause = function () { if (!this.paused) window.__played.push('stop'); this.paused = true; };
    window.firebase = { auth: () => ({ currentUser: { uid: 'u1' }, onAuthStateChanged: () => () => {}, signInAnonymously: () => Promise.resolve() }), functions: () => ({ httpsCallable: () => () => Promise.reject(new Error('off')) }), firestore: Object.assign(() => ({}), { FieldValue: { serverTimestamp: () => 0 } }) };
    const st = window.setTimeout; window.setTimeout = function (fn, ms, ...a) { if (ms === 15000) return 0; return st.call(this, fn, ms, ...a); };
  });
  await page.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await page.goto(pathToFileURL(path.resolve('public/index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => {
    document.getElementById('main-app').style.setProperty('display', 'block', 'important'); const ov = document.getElementById('loading-overlay'); if (ov) ov.style.setProperty('display', 'none', 'important');
    window.__logs = []; const see = GameLog.see; GameLog.see = function (gm, s) { window.__logs.push(JSON.parse(JSON.stringify(Object.assign({ g: gm }, s)))); return see.apply(this, arguments); };
  });
  const G = () => page.evaluate(() => JSON.parse(JSON.stringify(LL._g())));
  const KO = /[가-힯]/, TH = /[฀-๿]/;

  // the doorway: the 10th tile (3 + 3 + 3 + 1), English first, Thai + Korean + 👥 on hover, 👥 6 badge
  const tiles = await page.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ t: x.textContent.replace(/\s+/g, ''), y: Math.round(x.getBoundingClientRect().top), w: x.scrollWidth <= x.clientWidth + 1, title: x.title })));
  assert.equal(tiles.length, 23); assert.match(tiles[9].t, /^🃏Liar$/);   // V101.454 ♟ Blind Grid is the 11th, V101.453 🎲 House Rule the 12th
  assert.deepEqual([0, 3, 6, 9].map((i) => new Set(tiles.slice(i, i + 3).map((x) => x.y)).size), [1, 1, 1, 1], 'rows of 3, the 10th on the 4th (with ♟ 🎲)');
  assert.ok(tiles[9].y > tiles[6].y, 'a 4th row'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = tiles[9].title.split('\n');
  assert.ok(tip.length === 3 && /^Liar's Ledger · /.test(tip[0]) && TH.test(tip[0]) && KO.test(tip[1]) && tip[2] === '👥 🤖 2–6 · 🌐 2–6', 'hover: Thai, Korean, 👥 🤖 2–6 · 🌐 2–6 (V101.500: the 🌐 room count too)');
  assert.deepEqual(await page.$eval('#u-liar-chip', (b) => [b.textContent, b.getAttribute('onclick')]), ["🃏Liar's Ledgerbluff the total", 'liarOpen()']);
  assert.deepEqual(await page.$eval('#gs-liar', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick'), b.querySelector('.fb-n') && b.querySelector('.fb-n').dataset.roomMax]), ["🃏Liar'sLedgerbluffthetotal", 'liarOpen()', '6'], 'PC tile, 👥 6 friends badge (V101.428 room)');
  assert.equal(await page.evaluate(() => GameLock.need('liar')), 6, 'opens at LV.6');

  // the first open = the tour: one page, 5 lines, the game's name on top, silent until 🔈 Listen, then line after line
  await page.click('#sch-liar-btn');
  assert.ok(await page.isVisible('#ll-tour'), 'first open = the tour');
  assert.equal(await page.textContent('#ll-tour h3'), "🃏 Liar's Ledger");
  assert.equal(await page.$$eval('#ll-tour .ll-rule', (r) => r.length), 5);
  assert.ok(await page.$$eval('#ll-tour .ll-rule', (r) => r.every((x) => !/[฀-๿]/.test(x.querySelector('b').textContent) && /[฀-๿]/.test(x.querySelector('small').textContent))), 'English line first, Thai under it');
  assert.deepEqual(await page.evaluate(() => window.__played), [], 'silent until asked');
  await page.click('#ll-voice');
  assert.deepEqual(await page.evaluate(() => window.__played), ['liar-voice/t1.mp3']); assert.equal(await page.textContent('#ll-voice'), '⏹ Stop');
  await page.evaluate(() => window.__aud.onended()); assert.equal(await page.evaluate(() => window.__played.slice(-1)[0]), 'liar-voice/t2.mp3', 'then line 2');
  await page.click('#ll-voice'); assert.equal(await page.textContent('#ll-voice'), '🔈 Listen');
  await page.click('#ll-tnext');
  assert.equal(await page.evaluate(() => localStorage.getItem('llTourSeen')), '1');

  // the lobby: 👥 2–6, 🥄 1–3, remembered
  assert.ok(await page.isVisible('#ll-start'));
  assert.deepEqual(await page.$$eval('#llModal .ll-pick button', (b) => b.map((x) => x.id)), ['ll-mode-0', 'll-mode-1', 'll-n2', 'll-n3', 'll-n4', 'll-n5', 'll-n6', 'll-lv1', 'll-lv2', 'll-lv3']);
  await page.click('#ll-n3'); await page.click('#ll-lv3');
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('llSeats'), localStorage.getItem('llLevel')]), ['3', '3']);
  assert.match(await page.textContent('#ll-clock'), /30 s a turn/);
  assert.ok(await page.$eval('#ll-clock', (e) => !!e.closest('#ll-start')), 'the clock line lives in ▸ Start (owner: one line less)');

  // a game: 3 seats, 🧠, a fixed seed; the bots answer fast
  await page.evaluate(() => { LL._bots(30, 60); LL.start(12345); });
  let g = await G();
  assert.deepEqual([g.n, g.phase, g.round, g.players[0].hand.length], [3, 'talk', 1, 3]);
  assert.equal(await page.$$eval('#ll-seats .ll-seat', (s) => s.length), 3);
  const myTurn = () => page.waitForFunction(() => { const g = LL._g(); return g && (g.phase !== 'talk' || g.turn === 0); }, null, { timeout: 15000 });
  await myTurn(); g = await G();
  if (g.phase === 'talk') {
    assert.deepEqual(await page.$$eval('#llModal .ll-cards .ll-card', (c) => c.map((x) => +x.textContent)), g.players[0].hand, 'my 3 cards');
    const min = g.claim ? g.claim.n + 1 : 1;
    assert.equal(await page.textContent('#ll-val').then((t) => parseInt(t, 10)), min, 'starts at the lowest I may say');
    assert.equal(await page.isDisabled('#ll-minus'), true, '− stops at the lowest');
    assert.equal(await page.isDisabled('#ll-call'), !g.claim, '🤥 only on a claim');
    await page.click('#ll-plus'); await page.click('#ll-plus');
    assert.match(await page.textContent('#ll-raise'), new RegExp('Raise to ' + (min + 2)));
    await page.click('#ll-raise');
    g = await G();
    assert.ok(g.talk.some((t) => t.by === 0 && t.n === min + 2) || g.phase !== 'talk', 'my claim is said');
  }
  // keep playing: raise on my turn until somebody calls; then the reveal
  const toShow = async () => {
    for (let i = 0; i < 80; i++) {
      await page.waitForFunction(() => { const g = LL._g(); return g && (g.phase !== 'talk' || g.turn === 0); }, null, { timeout: 15000 });
      const s = await G(); if (s.phase !== 'talk') return s;
      if (s.claim && s.claim.n > 12) await page.click('#ll-call'); else await page.click('#ll-raise');
    }
    throw new Error('no reveal');
  };
  g = await toShow();
  assert.equal(g.phase, 'show');
  await page.waitForSelector('#ll-rev');
  assert.equal(await page.$$eval('#ll-rev > div', (r) => r.length), 3, 'every hand shown');
  assert.equal(await page.$$eval('#ll-rev .ll-card', (c) => c.length), 9);
  assert.match(await page.textContent('#ll-total'), new RegExp('Table total ' + g.res.total));
  assert.match(await page.textContent('#ll-total'), g.res.truth ? /told the truth/ : /bluffed/);
  assert.match(await page.textContent('#ll-out'), /loses a ❤|You lose a ❤/);
  await page.waitForFunction(() => !document.getElementById('ll-next').disabled);
  await page.click('#ll-next');
  g = await G(); assert.ok(g.round === 2 || g.phase === 'end');

  // out of time = +1 (my clock, sped up)
  if (g.phase === 'talk') {
    await myTurn(); g = await G();
    if (g.phase === 'talk' && g.turn === 0) {
      const want = g.claim ? g.claim.n + 1 : 1;
      await page.evaluate(() => LL._clock(2, 50));
      await page.waitForFunction((w) => LL._g().talk.some((t) => t.by === 0 && t.auto && t.n === w) || LL._g().phase !== 'talk', want, { timeout: 5000 });
      assert.ok((await G()).talk.some((t) => t.by === 0 && t.auto) || (await G()).phase !== 'talk', 'out of time: one more said for me');
      await page.evaluate(() => LL._clock(30, 1000));
    }
  }

  // to the end: call on every turn of mine; out → ⏩ Skip
  for (let i = 0; i < 200; i++) {
    await page.waitForFunction(() => { const g = LL._g(); return g && (g.phase !== 'talk' || g.turn === 0 || g.players[0].lives <= 0); }, null, { timeout: 15000 });
    const s = await G();
    if (s.phase === 'end') break;
    if (s.phase === 'show') { await page.waitForFunction(() => !document.getElementById('ll-next').disabled); await page.click('#ll-next'); continue; }
    if (s.players[0].lives <= 0) { assert.ok(await page.isVisible('#ll-skip'), 'out: ⏩ Skip'); await page.click('#ll-skip'); continue; }
    if (s.claim) await page.click('#ll-call'); else await page.click('#ll-raise');
  }
  g = await G(); assert.equal(g.phase, 'end');
  assert.equal(await page.$$eval('#ll-rank > div', (r) => r.length), 3, 'a ranking of every seat');
  assert.match(await page.textContent('#ll-final'), /wins|You win/);
  assert.deepEqual(await page.$$eval('#llModal .ll-endrow button', (b) => b.map((x) => x.textContent)), ['⬅ Players', '↻ Play again'], 'one row');
  const log = await page.evaluate(() => window.__logs.filter((l) => l.g === 'liar').pop());
  assert.deepEqual([log.done, log.mode, log.win, log.n, log.res.length], [true, '3p-l3', g.winner === 0 ? 'w' : 'l', g.hist.length, g.hist.length], 'game_plays: liar, 3p-l3, one entry a round');
  assert.match(log.score, /^[1-3]\/3$/);
  await page.click('#llModal .ll-back');
  assert.match(await page.textContent('#ll-won'), /won [01] of 1 at this table/);

  // 6 seats fit 320 px
  await page.setViewportSize({ width: 320, height: 640 });
  await page.click('#ll-n6'); await page.evaluate(() => { LL._bots(5000, 6000); LL.start(77); });
  await page.waitForTimeout(300);
  const fit = await page.$eval('#llModal .modal-content', (c) => ({ w: c.scrollWidth <= c.clientWidth + 1, seats: [...c.querySelectorAll('.ll-seat')].every((s) => s.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1) }));
  assert.deepEqual(fit, { w: true, seats: true }, '6 seats, 320 px: nothing sideways');
  // V101.443 (owner) the bots have character names
  assert.deepEqual(await page.$$eval('#ll-seats .ll-seat .nm', (n) => n.map((x) => x.textContent)), ['You', 'Ace', 'Joker', 'Dealer', 'Shark', 'Queen'], 'the bots: Ace · Joker · Dealer · Shark · Queen');
  await page.evaluate(() => LL.close());
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('liar-qa: OK — 10th tile (3+3+3+1), TH + KR + 👥 hover, 👥 6 badge, LV.6; one-page tour silent until 🔈 Listen (t1→t2); 👥 2–6 · 🥄 1–3 kept; my turn: cards, − / ＋ from the lowest, Raise, Liar only on a claim; the reveal (hands, total, truth / bluff, ❤ lost); out of time = +1; to the end with ⏩ Skip when out; ranking + one end row; 🏆 won X of Y; game_plays liar 3p-l3 a round each; 6 seats at 320 px');
})().catch((e) => { console.error(e); process.exit(1); });
