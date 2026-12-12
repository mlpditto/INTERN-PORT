// V101.534 💊 Label Snap · game 20 (docs/features/label-snap.md S1–S17) on the REAL index.html through the 🧰 kit harness, phone
// 390 × 844 + 320 px + iPad. A manual clock drives it: SNAP._manual(true) stops the game's own interval and SNAP._at(ms) moves the
// game time, so the blur, the 🔒, the bots and ⏱ time-up are all read on a made-up clock (no waiting). The rules themselves are in
// scripts/snap-rules-check.cjs; this test proves the screen: the wiring (rules ≤ 24, 🏆 boards per level = the best score, season
// quiet), the 20th tile (hover EN · TH · KR + 👥 🤖 4, the 🤖 badge, open at LV.1), the 5-line tour, the header, the lobby (banner,
// 4 seats, 🥄 levels), a whole Easy game (blur, wrong −1 + 🔒, right +1 + the card back with the sample note, ⏱ time-up glow, the
// end with places, my pile, the banner again), one game_plays doc, ✕ mid-game = no log, and 320 / 390 / iPad fit. Every assert's
// message quotes the doc's rule it checks. SNAP_SHOTS=<dir> saves screens.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./lib/game-kit-harness.cjs');
const SHOTS = process.env.SNAP_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const read = (f) => fs.readFileSync(path.resolve(H.ROOT, f), 'utf8');

// ---- the wiring (static) ---------------------------------------------------------------------------------------------------------
const html = read('public/index.html');
for (const f of ['snap-cards.js', 'snap-rules.js', 'snap.js']) assert.ok(new RegExp('<script src="' + f.replace('.', '\\.') + '\\?v=V101\\.\\d+" defer></script>').test(html), f + ' is loaded (defer, ?v=)');
const at0 = (f) => html.indexOf('"' + f);
assert.ok(at0('game-kit.js') < at0('snap-cards.js') && at0('snap-cards.js') < at0('snap-rules.js') && at0('snap-rules.js') < at0('snap.js') && at0('snap.js') < at0('game-lock.js'), 'the kit → the cards → the rules → the game → game-lock');
const rules = read('firestore.rules');
assert.ok(/'karaoke', 'snap'\]/.test(rules), "S13: game_plays: game 'snap' (firestore.rules — deploy rules)");
assert.ok(rules.includes("d.game != 'snap'") && rules.includes('int(d.score) <= 24'), 'S13: a snap score is at most 24 (one point a card)');
assert.equal(read('public/game-top-rank.js'), read('functions/game-top-rank.js'), 'the two GameTopRank copies stay identical');
for (const f of ['public/game-top-rank.js', 'functions/game-top-rank.js']) {
  const T = require(path.resolve(H.ROOT, f));
  for (const l of [1, 2, 3]) assert.ok(T.GAMES.includes('snap' + l), f + ': a 🏆 board snap' + l);
  const ps = [{ userId: 'a', game: 'snap', mode: 'l1', win: 'l', score: '9', endedAt: 1 }, { userId: 'a', game: 'snap', mode: 'l1', win: 'w', score: '14', endedAt: 2 },
    { userId: 'b', game: 'snap', mode: 'l1', win: 'l', score: '11', endedAt: 3 }, { userId: 'c', game: 'snap', mode: 'l2', win: 'w', score: '20', endedAt: 4 },
    { userId: 'e', game: 'snap', mode: 'l1', win: null, score: '22', endedAt: 5 }, { userId: 'f', game: 'snap', mode: 'l1', win: 'l', score: '0', endedAt: 6 },
    { userId: 'g', game: 'snap', mode: 'l1', win: 'l', score: '-2', endedAt: 7 }];
  assert.deepEqual(T.board(ps, 'snap1').map((r) => [r.userId, r.v]), [['a', 14], ['b', 11]], 'S13: 🏆 Top 5 = the best score per level (left early, another level, 0 or below do not count)');
}
assert.match(read('public/christmas.js'), /'karModal', 'snapModal'\]/, 'the season music / snow go quiet while 💊 is open');
const cards = require(path.resolve(H.ROOT, 'public/snap-cards.js'));
assert.equal(cards.list.length, 24, 'S2: 24 cards');
assert.equal(cards.SNAP_CHECKED, false, 'S14: the drug data is not signed off yet → the sample label stays');
assert.ok(!/<img|\.png|\.jpg|\.webp/i.test(read('public/snap.js')), 'S17: our own SVG pictures, no image files');

(async () => {
  const t = await H.open({ kit: false, local: { snapSound: 'on' } });
  const p = t.page;
  const shot = (n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);
  await p.evaluate(() => { SNAP._manual(true); window.__cues = []; const c = SNAP.K.cue; SNAP.K.cue = function (k) { window.__cues.push(k); return c.apply(this, arguments); }; });
  const at = (ms) => p.evaluate((x) => SNAP._at(x), ms);
  const now = () => p.evaluate(() => SNAP._now());
  const G = () => p.evaluate(() => { const g = SNAP._g(); return g && JSON.parse(JSON.stringify({ phase: g.phase, board: g.board, taken: g.taken, total: g.total, lv: g.lv, round: g.round, scores: g.seats.map((s) => s.score), locks: g.seats.map((s) => s.lock), pile: g.seats[0].pile, last: g.last })); });
  const cues = () => p.evaluate(() => window.__cues.splice(0));
  const txt = (sel) => p.$eval(sel, (e) => e.textContent);
  const doneLogs = async () => new Set((await t.logs()).filter((x) => x.done && x.g === 'snap').map((x) => x.id)).size;   // GameLog writes one doc per game id (see() runs on every render)
  const slotOf = (g, id) => g.board.indexOf(id);

  // ---- the doorway: the 20th tile, hover, 👥 🤖 4, menu + PC tile, open at LV.1 -----------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 20); const last = tiles[19];
  assert.equal(last.id, 'sch-snap-btn', 'user POV 1: Games row ▸ 💊 Label Snap (the 20th tile, after 🎤)'); assert.equal(tiles[18].id, 'sch-karaoke-btn'); assert.ok(tiles.every((x) => x.w), 'no tile name is cut');
  const tip = last.title.split('\n');
  assert.ok(tip.length === 3 && /^Label Snap · /.test(tip[0]) && H.TH.test(tip[0]) && H.KO.test(tip[1]) && tip[2] === '👥 🤖 4', 'S16 + user POV 1: hover = English · Thai, Korean, 👥 🤖 4');
  assert.equal(await p.$eval('#sch-snap-btn .bot-n', (e) => e.dataset.seats), '4', 'user POV 1: a 🤖 badge, like the other games with bots');
  assert.deepEqual(await p.$eval('#u-snap-chip', (b) => b.getAttribute('onclick')), 'snapOpen()', 'user POV 1: 🎮 menu ▸ 💊 Label Snap');
  assert.deepEqual(await p.$eval('#gs-snap', (b) => [b.textContent.replace(/\s+/g, ''), b.getAttribute('onclick')]), ['💊LabelSnapreadthelabelfast', 'snapOpen()'], 'user POV 1: 🎮 Games ▸ 💊 Label Snap');
  assert.equal(await p.evaluate(() => GameLock.need('snap')), 1, 'user POV 1: opens at LV.1');
  assert.equal(await p.evaluate(() => { window.myUserDoc = {}; myScore = 0; updateGrandLineDashboard(); return lvNow; }), 1);
  assert.equal(await p.$eval('#sch-snap-btn', (e) => e.classList.contains('gl-lock')), false, 'user POV 1: LV.1 = the door is open from the start');
  await p.evaluate(() => { const m = document.getElementById('achievementUnlockModal'); if (m) m.style.display = 'none'; });

  // ---- user POV 2: the first open = the one-page tour (5 lines, EN then TH) --------------------------------------------------------
  await p.click('#sch-snap-btn');
  await H.tour(t, { key: 'snap', lines: 5 });
  assert.ok(await p.$$eval('#snap-tour .snap-rule', (r) => r.every((x) => /[가-힯]/.test(x.title))), 'S16: Korean on hover of every tour line');
  await p.click('#snap-tnext');
  assert.equal(await p.evaluate(() => localStorage.getItem('snapTourSeen')), '1', 'the tour shows once');

  // ---- user POV 3: the lobby ------------------------------------------------------------------------------------------------------
  await H.shell(t, { key: 'snap', name: 'Label Snap' });
  const lob = await p.evaluate(() => ({ banner: document.getElementById('snap-banner') && document.getElementById('snap-banner').textContent,
    prev: document.getElementById('snap-prev').children.length, prevTxt: document.getElementById('snap-prev').textContent,
    lv: [...document.querySelectorAll('#snapModal [id^="snap-lv"]')].map((b) => b.textContent.replace(/\s+/g, '')),
    top: !!document.querySelector('#snapModal [data-gtop="snap1"]'), start: !!document.getElementById('snap-start'), clock: document.getElementById('snap-clock').textContent }));
  assert.ok(lob.banner && lob.banner.includes('ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ'), 'S14: while SNAP_CHECKED is false the lobby shows the orange banner');
  assert.equal(lob.prev, 4, 'S1 + user POV 3: the 4 seats (You + 3 bots)');
  assert.ok(/Fox/.test(lob.prevTxt) && /Owl/.test(lob.prevTxt) && /Cat/.test(lob.prevTxt), 'user POV 3: You + 🦊 Fox · 🦉 Owl · 🐱 Cat');
  assert.equal(lob.lv.length, 3); assert.ok(/Easy/.test(lob.lv[0]) && /Medium/.test(lob.lv[1]) && /Hard/.test(lob.lv[2]), 'user POV 3: 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.ok(lob.top && lob.start, 'user POV 3: 🏆 Top 5 of the picked level, ▸ Start');
  assert.match(lob.clock, /10 s a card · wrong = −1 \+ 🔒 2 s · 24 cards/, 'S5 + S8 in the lobby note');
  await p.click('#snap-lv2'); assert.ok(await p.$('#snapModal [data-gtop="snap2"]'), 'S13: the 🏆 board follows the level');
  await p.click('#snap-lv1');
  await H.fit(t, { key: 'snap', sizes: [[320, 568], [390, 844], [768, 1024]] });
  await shot('lobby');

  // ---- an Easy game on a made-up clock ---------------------------------------------------------------------------------------------
  await p.evaluate(() => SNAP.K.start(7));
  let g = await G();
  assert.equal(g.lv, 1); assert.equal(g.board.filter(Boolean).length, 8, 'S3: Easy = 8 cards on the board');
  assert.equal(await p.$$eval('#snap-board button.snap-card', (b) => b.length), 8);
  assert.equal(await p.$$eval('#snap-seats .snap-seat', (s) => s.length), 4, 'S1: You + 3 bots at the table');
  assert.equal(await txt('#snap-k'), '🃏 Card 1 / 24', 'round x / 24');
  assert.ok(await p.$('#snap-pic'), 'S16: Easy shows the pictogram in the frame');
  assert.ok(H.TH.test(await txt('#snap-line')), 'S16: the clue line is Thai');
  assert.ok(await p.$eval('#snap-clue', (e) => e.classList.contains('blur')), 'S6: the clue is blurred for the first 0.5 s');
  const s0 = slotOf(g, g.round.card), wrong0 = g.board.findIndex((x, i) => x && i !== s0);
  await p.click('#snap-c' + s0);
  assert.equal((await G()).scores[0], 0, 'S6: a tap in the blur does nothing');
  await at(500);
  assert.equal(await p.$eval('#snap-clue', (e) => e.classList.contains('blur')), false, 'S6: sharp after 0.5 s');
  await p.click('#snap-c' + wrong0);
  g = await G();
  assert.equal(g.scores[0], -1, 'S8: a wrong tap = −1');
  assert.equal(await txt('#snap-lk0'), '🔒', 'S8: … and you are locked 🔒');
  assert.match(await txt('#snap-msg'), /✗ −1 · locked 2 s 🔒/, 'S8: the toast says −1 · locked 2 s');
  assert.ok(await p.$eval('#snap-c' + wrong0, (e) => e.classList.contains('bad')), 'the wrong card turns red');
  assert.deepEqual(await cues(), ['wrong'], 'S17: the wrong cue');
  await p.click('#snap-c' + s0);
  assert.equal((await G()).scores[0], -1, 'S8: locked = the right card does nothing for 2 s');
  await at(2499); assert.equal(await txt('#snap-lk0'), '🔒', 'S8: still locked at 1.999 s');
  await at(2500); assert.equal(await txt('#snap-lk0'), '', 'S8: the lock ends after 2 s');
  assert.equal((await G()).phase, 'clue', 'no Easy bot before 3.5 s after the blur (S12)');
  await p.click('#snap-c' + s0);
  g = await G();
  assert.equal(g.scores[0], 0, 'S7: right first = +1');
  assert.equal(g.pile.length, 1, 'S7: … and the card is yours');
  assert.deepEqual(await cues(), ['grab'], 'S17: the grab cue');
  assert.equal(await p.$eval('#snap-back .who', (e) => e.textContent), '✓ You took it · +1');
  assert.ok(await p.$eval('#snap-s0', (e) => e.classList.contains('got')), 'my seat lights up');
  assert.match(await txt('#snap-tp'), /^Tell the patient: /, 'S7 + user POV 5: the back says "Tell the patient"');
  assert.ok(H.TH.test(await txt('#snap-tp')), 'S16: the card back is Thai');
  assert.ok((await txt('#snap-bnote')).includes('ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ'), 'S14: every card back ends with "ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ"');
  assert.equal(g.board[s0] !== g.round.card && !!g.board[s0], true, 'S3: the taken card is replaced from the deck');
  await shot('back');
  await at(2500 + 2999); assert.equal((await G()).phase, 'back', 'S7: the back stays 3 s');
  await at(2500 + 3000); g = await G();
  assert.equal(g.phase, 'clue', 'S7: then the next card');
  assert.equal(await txt('#snap-k'), '🃏 Card 2 / 24');

  // ---- S10: nobody right in 10 s → glow, nobody scores, ▸ goes on sooner -----------------------------------------------------------
  await p.evaluate(() => SNAP._g().seats.forEach((s) => { if (s.bot) s.plan = null; }));
  const t2 = g.round.sharp, card2 = g.round.card, sc2 = g.scores.slice();
  await at(t2 + 9999); assert.equal((await G()).phase, 'clue', 'S10: still in play at 9.999 s after the blur');
  await at(t2 + 10000); g = await G();
  assert.equal(g.phase, 'miss', 'S10: nobody right in 10 s → time up');
  assert.deepEqual(g.scores, sc2, 'S10: nobody scores');
  assert.ok(g.board.includes(card2), 'S10: the card stays on the board');
  assert.ok(await p.$eval('#snap-c' + slotOf(g, card2), (e) => e.classList.contains('glow')), 'S10: the card glows');
  assert.match(await txt('#snap-msg'), /⏱ Time up · nobody scores/, 'S10: the toast says time up');
  assert.deepEqual(await cues(), ['miss']);
  await shot('miss');
  await p.click('#snap-next'); g = await G();
  assert.equal(g.phase, 'clue', 'S10: tap ▸ to go on sooner');
  assert.equal(g.taken, 1, 'the missed card is not counted as taken');

  // ---- play on to the end: bots take some, I take the rest ------------------------------------------------------------------------
  const fin = await p.evaluate(() => {
    let guard = 0, botTook = 0;
    while (SNAP._g() && SNAP._g().phase !== 'over' && guard++ < 2000) {
      const g = SNAP._g(), t = SNAP._now();
      if (g.phase === 'clue') {
        if (g.k % 3 === 0) { const before = g.taken; SNAP._at(g.round.end); if (SNAP._g().taken > before) botTook++; continue; }   // let the bots race
        if (t < g.round.sharp) { SNAP._at(g.round.sharp + 50); continue; }
        if (t < g.seats[0].lock) { SNAP._at(g.seats[0].lock); continue; }
        if (SNAP._g().phase === 'clue') { SNAP.tap(g.board.indexOf(g.round.card)); continue; }
      } else SNAP.next();
    }
    return { guard, botTook };
  });
  g = await G();
  assert.equal(g.phase, 'over', 'S11: the game ends');
  assert.equal(g.taken, 24, 'S11: when all 24 cards are taken');
  assert.ok(fin.botTook > 0, 'the bots take cards too (S12)');
  const end = await p.evaluate(() => ({ res: document.getElementById('snap-res').textContent, rows: document.querySelectorAll('#snap-rev > div').length,
    pile: document.querySelectorAll('#snap-pile button').length, banner2: !!document.getElementById('snap-banner2') }));
  assert.equal(end.rows, 4, 'S11 + user POV 6: the places of all 4 seats');
  assert.equal(end.pile, g.pile.length, 'user POV 6: my pile of cards');
  assert.ok(end.banner2, 'S14: the sample-data banner on the end too');
  await p.click('#snap-p0');
  assert.ok(await p.$('#snap-pback'), 'user POV 6: tap a pile card to re-read its back');
  assert.ok((await txt('#snap-pback')).includes('ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ'), 'S14: the re-read back carries the sample note too');
  await H.endRow(t, { key: 'snap' });
  assert.ok(await p.$('#snapModal [data-gtop-end="snap1"], #snapModal [data-gtop="snap1"]'), 'user POV 6: 🏆 Top 5 on the end');
  await shot('end');
  const lp = await t.lastPlay();
  assert.equal(lp.g, 'snap'); assert.equal(lp.mode, 'l1', "S13: mode 'l1'");
  assert.equal(lp.n, 24); assert.equal(lp.score, String(g.scores[0]), 'S13: the score');
  assert.ok(lp.res.includes('r' + g.pile.length) && lp.res.some((x) => /^w\d+$/.test(x)) && lp.res.some((x) => /^p[1-4]$/.test(x)), 'S13: rights, wrongs, place');
  assert.ok(lp.win === 'w' || lp.win === 'l');
  assert.ok(Number(lp.score) <= 24, 'S13: at most 24 (the rules cap)');
  assert.equal(await doneLogs(), 1, 'S13: one game_plays doc per finished game');
  await H.fit(t, { key: 'snap', sizes: [[320, 568], [390, 844], [768, 1024]] });

  // ---- S15: play fits 320 / 390 / iPad, cards ≥ 64 px, frame and board never cover each other (Easy and Medium) --------------------
  for (const lv of [1, 2]) {
    await p.evaluate((l) => { SNAP.K.set('lv', l); SNAP.K.start(11); }, lv);
    for (const [w, h] of [[320, 568], [390, 844], [768, 1024]]) {
      await p.setViewportSize({ width: w, height: h });
      const f = await p.evaluate(() => {
        const fr = document.getElementById('snap-frame').getBoundingClientRect(), bd = document.getElementById('snap-board').getBoundingClientRect();
        const c = document.querySelector('#snapModal .modal-content'), ws = [...document.querySelectorAll('#snap-board .snap-card')].map((e) => e.getBoundingClientRect().width);
        return { n: ws.length, min: Math.min(...ws), gap: bd.top - fr.bottom, side: c.scrollWidth <= c.clientWidth + 1 };
      });
      assert.equal(f.n, lv === 1 ? 8 : 12, 'S3: board ' + (lv === 1 ? 8 : 12));
      assert.ok(f.min >= 64, 'S15: cards ≥ 64 px wide at ' + w + ' px (' + f.min + ')');
      assert.ok(f.gap >= 0, 'S15: the clue frame and the board never cover each other at ' + w + ' px');
      assert.ok(f.side, 'S15: no side scroll at ' + w + ' px');
    }
    await p.setViewportSize({ width: 390, height: 844 });
    if (lv === 1) await shot('play-320');
  }

  // ---- ✕ mid-game = no log -------------------------------------------------------------------------------------------------------
  await at(600); await p.click('#snap-close');
  assert.equal(await p.isVisible('#snapModal'), false, '✕ closes');
  assert.equal(await doneLogs(), 1, 'S13: a game left early is not logged');
  assert.equal(await p.evaluate(() => SNAP._g()), null, 'the unfinished game is dropped');
  await p.evaluate(() => snapOpen());
  assert.equal(await p.isVisible('#snap-tour'), false, 'the second open skips the tour');

  await t.done('snap-qa: ALL PASS');
})().catch((e) => { console.error(e); process.exit(1); });
