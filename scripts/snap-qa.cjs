// V101.534 💊 Label Snap · game 20 (docs/features/label-snap.md S1–S17) on the REAL index.html through the 🧰 kit harness, phone
// 390 × 844 + 320 px + iPad. A manual clock drives it: SNAP._manual(true) stops the game's own interval and SNAP._at(ms) moves the
// game time, so the blur, the 🔒, the bots and ⏱ time-up are all read on a made-up clock (no waiting). The rules themselves are in
// scripts/snap-rules-check.cjs; this test proves the screen: the wiring (rules ≤ 24, 🏆 boards per level = the best score, season
// quiet), the 20th tile (hover EN · TH · KR + 👥 🤖 4, the 🤖 badge, open at LV.1), the 5-line tour, the header, the lobby (banner,
// 4 seats, 🥄 levels), a whole Easy game (blur, wrong −1 + 🔒, right +1 + the card back with the sample note, ⏱ time-up glow, the
// end with places, my pile, the banner again), one game_plays doc, ✕ mid-game = no log, and 320 / 390 / iPad fit. Every assert's
// message quotes the doc's rule it checks. S18 "แจ้งข้อมูลผิด": 🚩 on the back marks a card without stopping the clock, the end-screen
// form (5 parts, limits, the no-patient-data line), one report doc with the listed fields, the second send refused, offline keeps the
// text. V101.537 S4a: the cards on screen take a new order on the next card, the same seed deals the same order.
// SNAP_SHOTS=<dir> saves screens.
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
assert.ok(rules.includes("d.game != 'snap'") && rules.includes('int(d.score) <= 36'), 'S13: a snap score is at most 36 (one point a card, Hard deals 36)');
{ // S18e: the report rule in `reports` (the emulator test of it: scripts/rules-snap-report.emu.cjs)
  const m = rules.replace(/\r/g, '').match(/match \/reports\/\{reportId\} \{([\s\S]*?)\n    \}/);
  assert.ok(m && /snapReportOk\(reportId\) : true/.test(m[1]) && /allow read, update, delete: if isAdmin\(\);/.test(m[1]), 'S18e: reports — snap reports go through snapReportOk, other types keep the open create, only admins read / edit');
  assert.ok(/reportId == 'snap_' \+ d\.cardId \+ '_' \+ d\.dataVer \+ '_' \+ request\.auth\.uid/.test(rules) && /d\.text\.size\(\) >= 4 && d\.text\.size\(\) <= 200/.test(rules) && /d\.source\.size\(\) <= 120/.test(rules), 'S18e: own doc id per card + data version, text 4–200, source ≤ 120');
}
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
assert.match(read('public/christmas.js'), /'karModal', 'snapModal'(, 'ichModal')?(, 'kidneyModal')?\]/, 'the season music / snow go quiet while 💊 is open');
const cards = require(path.resolve(H.ROOT, 'public/snap-cards.js'));
assert.equal(cards.list.length, 36, 'S2: 36 cards in the data');
assert.deepEqual([1, 2, 3].map((l) => cards.deck(l).length), [24, 24, 36], 'S2: dealt 24 / 24 / 36 (the 5 Claude-ruled cards too, the 12 special on Hard, every card on Hard)');
assert.equal(cards.SNAP_CHECKED, false, 'S14: the drug data is not signed off yet → the sample label stays');
assert.ok(!/<img|\.png|\.jpg|\.webp/i.test(read('public/snap.js')), 'S17: our own SVG pictures, no image files');

(async () => {
  const t = await H.open({ kit: false, local: { snapSound: 'on' } });
  const p = t.page;
  const shot = async (n) => { if (!SHOTS) return; await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };   // 250 ms: the blur's .15 s transition settles
  await p.evaluate(() => { SNAP._manual(true); window.__cues = []; const c = SNAP.K.cue; SNAP.K.cue = function (k) { window.__cues.push(k); return c.apply(this, arguments); }; });
  const at = (ms) => p.evaluate((x) => SNAP._at(x), ms);
  const now = () => p.evaluate(() => SNAP._now());
  const G = () => p.evaluate(() => { const g = SNAP._g(); return g && JSON.parse(JSON.stringify({ phase: g.phase, board: g.board, taken: g.taken, total: g.total, lv: g.lv, round: g.round, scores: g.seats.map((s) => s.score), locks: g.seats.map((s) => s.lock), pile: g.seats[0].pile, last: g.last })); });
  const cues = () => p.evaluate(() => window.__cues.splice(0));
  const txt = (sel) => p.$eval(sel, (e) => e.textContent);
  const doneLogs = async () => new Set((await t.logs()).filter((x) => x.done && x.g === 'snap').map((x) => x.id)).size;   // GameLog writes one doc per game id (see() runs on every render)
  const slotOf = (g, id) => g.board.indexOf(id);
  const onScreen = () => p.$$eval('#snap-board .snap-card', (b) => b.map((x) => x.dataset.id || null));

  // ---- the doorway: the 20th tile, hover, 👥 🤖 4, menu + PC tile, open at LV.1 -----------------------------------------------------
  const tiles = await p.$$eval('#u-games-row .u-game', (b) => b.map((x) => ({ id: x.id, t: x.textContent.replace(/\s+/g, ''), title: x.title, w: x.scrollWidth <= x.clientWidth + 1 })));
  assert.equal(tiles.length, 23); const last = tiles[19];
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
  assert.ok(!lob.banner, 'S14 V101.593 (owner K39, 2026-12-23): 🥄 Easy deals only the 24 pharmacist-read cards → no sample banner in the lobby');
  assert.equal(lob.prev, 4, 'S1 + user POV 3: the 4 seats (You + 3 bots)');
  assert.ok(/Fox/.test(lob.prevTxt) && /Owl/.test(lob.prevTxt) && /Cat/.test(lob.prevTxt), 'user POV 3: You + 🦊 Fox · 🦉 Owl · 🐱 Cat');
  assert.equal(lob.lv.length, 3); assert.ok(/Easy/.test(lob.lv[0]) && /Medium/.test(lob.lv[1]) && /Hard/.test(lob.lv[2]), 'user POV 3: 🥄 Easy · 🥄🥄 Medium · 🥄🥄🥄 Hard');
  assert.ok(lob.top && lob.start, 'user POV 3: 🏆 Top 5 of the picked level, ▸ Start');
  assert.match(lob.clock, /10 s a card · wrong = −1 \+ 🔒 2 s · 24 cards \(Hard 36\)/, 'S2 + S5 + S8 in the lobby note');
  await p.click('#snap-lv2'); assert.ok(await p.$('#snapModal [data-gtop="snap2"]'), 'S13: the 🏆 board follows the level');
  assert.ok(!(await p.$('#snap-banner')), 'S14 V101.593: 🥄🥄 Medium (the same 24 read cards) → no sample banner');
  await p.click('#snap-lv3'); assert.ok((await txt('#snap-banner')).includes('ข้อมูลตัวอย่าง ยังไม่ผ่านการตรวจ'), 'S14 V101.593: 🥄🥄🥄 Hard deals the 9 ★ cards nobody has read yet → the orange banner stays');
  await p.click('#snap-lv1');
  await H.fit(t, { key: 'snap', sizes: [[320, 568], [390, 844], [768, 1024]] });
  await shot('lobby');

  // ---- an Easy game on a made-up clock ---------------------------------------------------------------------------------------------
  await p.evaluate(() => SNAP.K.start(7));
  let g = await G();
  assert.equal(g.lv, 1); assert.equal(g.board.filter(Boolean).length, 8, 'S3: Easy = 8 cards on the board');
  assert.equal(await p.$$eval('#snap-board button.snap-card', (b) => b.length), 8);
  assert.equal(await p.$$eval('#snap-seats .snap-seat', (s) => s.length), 4, 'S1: You + 3 bots at the table');
  assert.equal(await txt('#snap-k'), '🃏 Card 1 / 24', 'S11: round x / 24 on Easy');
  assert.ok(await p.$('#snap-pic'), 'S16: Easy shows the pictogram in the frame');
  if (g.round.en) assert.ok(!H.TH.test(await txt('#snap-line')) && !!(await p.$('#snap-en')), 'S19: an English round shows the English line + the draft tag');
  else assert.ok(H.TH.test(await txt('#snap-line')) && !(await p.$('#snap-en')), 'S16: the clue line is Thai (no EN tag on a Thai round)');
  assert.ok(await p.$eval('#snap-clue', (e) => e.classList.contains('blur')), 'S6: the clue is blurred for the first 0.5 s');
  const s0 = slotOf(g, g.round.card), wrong0 = g.board.findIndex((x, i) => x && i !== s0);
  await p.click('#snap-c' + s0);
  assert.equal((await G()).scores[0], 0, 'S6: a tap in the blur does nothing');
  await at(500);
  assert.equal(await p.$eval('#snap-clue', (e) => e.classList.contains('blur')), false, 'S6: sharp after 0.5 s');
  const order1 = await onScreen();
  assert.deepEqual(order1, g.board, 'S4a: the screen shows the cards in the board order');
  await shot('shuffle-card1');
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
  assert.match(await txt('#snap-tp'), /^บอกคนไข้: /, 'S7 + S18h + user POV 5: the back says "บอกคนไข้:"');
  assert.ok(H.TH.test(await txt('#snap-tp')), 'S16: the card back is Thai');
  const rv1 = await p.evaluate(() => !!SnapCards.get(SNAP._g().round.card).reviewed);
  assert.equal((await txt('#snap-bnote')).includes('ยังไม่ผ่านการตรวจโดยเภสัชกร'), !rv1, 'S14: every card back ends with the badge row, and "ยังไม่ผ่านการตรวจโดยเภสัชกร" unless a pharmacist read the card');
  const want1 = await p.evaluate(() => SnapCards.get(SNAP._g().round.card).checked.join(' '));
  const bdg = await p.$eval('#snap-bnote-ic', (e) => ({ by: e.dataset.by, rv: e.dataset.rv, svg: e.querySelectorAll('svg').length, txt: e.textContent.trim(), col: getComputedStyle(e).color, w: e.querySelector('svg').getBoundingClientRect().width }));
  assert.ok(bdg.by === want1 && bdg.rv === (rv1 ? '1' : '0') && bdg.svg === want1.split(' ').length + (rv1 ? 1 : 0) && bdg.txt === '✓', 'S14: the badge = ✓ + rocket + three dots (+ cloud on a Claude-ruled card) (+ person once a pharmacist read it), in check order, no text but ✓ ' + bdg.by);
  // V101.570 S14: one card a pharmacist read (cala) and one not yet, straight from the badge maker; V101.593: para-tab is read now, mtx (★) is not
  const two = await p.evaluate(() => ['cala', 'mtx', 'para-tab'].map((id) => { const d = document.createElement('div'); d.innerHTML = SNAP._chk(SnapCards.get(id), 'x-' + id); const ic = d.querySelector('.ic');
    return { svg: ic.querySelectorAll('svg').length, rv: ic.dataset.rv, warn: !!d.querySelector('.snap-warn'), text: d.textContent, tip: ic.title }; }));
  assert.ok(two[0].rv === '1' && two[0].svg === 3 && !two[0].warn && !two[0].text.includes('ยังไม่ผ่าน'), 'S14: a pharmacist-read card (cala) = ✓ rocket · dots · person, no "ยังไม่ผ่านการตรวจโดยเภสัชกร" ' + JSON.stringify(two[0]));
  assert.ok(two[1].rv === '0' && two[1].svg === 2 && two[1].warn && two[1].text.includes('ยังไม่ผ่านการตรวจโดยเภสัชกร'), 'S14: a ★ card not read yet (mtx) = ✓ rocket · dots + "ยังไม่ผ่านการตรวจโดยเภสัชกร" ' + JSON.stringify(two[1]));
  assert.ok(two[2].rv === '1' && two[2].svg === 4 && !two[2].warn && !two[2].text.includes('ยังไม่ผ่าน'), 'S14 V101.593 (owner K39): para-tab (Claude ruled) is pharmacist-read now = ✓ rocket · dots · cloud · person, no "ยังไม่ผ่านการตรวจโดยเภสัชกร" ' + JSON.stringify(two[2]));
  assert.ok(!/grok|gpt|openai|xai|claude|duet/i.test(two[0].text + two[1].text + two[2].text), 'S14: no model name on any badge');
  assert.ok(bdg.col === 'rgb(154, 163, 184)' && Math.round(bdg.w) === 15, 'S14: badge icons 15 px, colour #9aa3b8');
  assert.ok(!/grok|gpt|openai|xai|claude/i.test(await txt('#snap-back')), 'S14: never a model or company name as text on the card back');
  assert.equal(g.board[s0] !== g.round.card && !!g.board[s0], true, 'S3: the taken card is replaced from the deck');
  // S18a: 🚩 on the back marks the card, no form, no pause
  assert.equal(await txt('#snap-flag'), '🚩', 'S18a: the card back has a small 🚩');
  const tFlag = await now(), myFlag = g.round.card;
  await p.click('#snap-flag');
  assert.equal(await txt('#snap-flag'), '✓ จดไว้ · กรอกตอนจบ', 'S18a: one tap marks it "✓ จดไว้ · กรอกตอนจบ"');
  assert.equal(await now(), tFlag, 'S18a: marking does not move or stop the clock');
  assert.equal((await G()).phase, 'back', 'S18a: still the card back');
  assert.equal(await p.$('#snap-rep'), null, 'S18a: no form mid-race');
  const ov = await p.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(), a = r('snap-flag'), b = r('snap-next'), c = r('snap-tp'), x = (m, n) => m.left < n.right && n.left < m.right && m.top < n.bottom && n.top < m.bottom; return [x(a, b), x(a, c)]; });
  assert.deepEqual(ov, [false, false], 'S18a + S15: 🚩 covers neither ▸ nor the back line');
  await shot('back');
  await at(2500 + 2999); assert.equal((await G()).phase, 'back', 'S7: the back stays 3 s');
  await at(2500 + 3000); g = await G();
  assert.equal(g.phase, 'clue', 'S7: then the next card');
  assert.equal(await txt('#snap-k'), '🃏 Card 2 / 24');

  // ---- S10: nobody right in 10 s → glow, nobody scores, ▸ goes on sooner -----------------------------------------------------------
  await p.evaluate(() => SNAP._g().seats.forEach((s) => { if (s.bot) s.plan = null; }));
  const t2 = g.round.sharp, card2 = g.round.card, sc2 = g.scores.slice();
  { // S4a: card 2 shows the cards in a new order (the board after card 1 was taken and refilled → shuffled)
    const order2 = await onScreen(), was = order1.map((id, i) => (i === s0 ? g.board[s0] : id));
    assert.deepEqual(order2, g.board, 'S4a: the screen follows the shuffled board');
    assert.notDeepEqual(order2, was, 'S4a: the next card starts with the cards in a new order');
    assert.ok(order1.filter((id, i) => id !== order1[s0] && order2[i] !== id).length >= 2, 'S4a: cards that stayed on the board changed place');
    await at(t2); await shot('shuffle-card2');
  }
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
    let guard = 0, botTook = 0, botFlag = null, minB = 99, en = 0, th = 0, enOpt = 0;
    const enBad = [];
    while (SNAP._g() && SNAP._g().phase !== 'over' && guard++ < 2000) {
      const g = SNAP._g(), t = SNAP._now();
      if (g.phase === 'clue') {
        minB = Math.min(minB, g.board.filter(Boolean).length);   // S3b: the board never shrinks
        { const L = document.getElementById('snap-line'), tag = document.getElementById('snap-en'), c = SnapCards.get(g.round.card);   // S16 / S19 on every card
          if (g.round.en) { en++; if (!tag || L.lang !== 'en' || L.textContent !== c.clueEn || !/คำแปลอังกฤษยังไม่ผ่านการตรวจ/.test(tag.textContent)) enBad.push(c.id); }
          else { th++; if (tag || L.textContent !== c.clue) enBad.push('th:' + c.id); }
          [...document.querySelectorAll('#snap-board button.snap-card')].forEach((b) => { const d = SnapCards.get(b.dataset.id), sp = b.querySelector('span'), eo = !!g.round.enOpt;   // S19b
            if (sp.textContent !== (eo ? d.en : d.short) || (sp.lang === 'en') !== eo) enBad.push('name:' + d.id); });
          if (g.round.enOpt) enOpt++; }
        if (g.k % 3 === 0) {   // let the bots race; the first card a bot takes I mark 🚩 on its back (S18b)
          const before = g.taken, end = g.round.end;
          if (!botFlag) { while (SNAP._g().phase === 'clue' && SNAP._now() < end) SNAP._at(SNAP._now() + 100); const h = SNAP._g(); if (h.phase === 'back' && h.round.by !== 0) { SNAP.flag(); botFlag = h.round.card; } }
          else SNAP._at(end);
          if (SNAP._g().taken > before) botTook++; continue;
        }
        if (t < g.round.sharp) { SNAP._at(g.round.sharp + 50); continue; }
        if (t < g.seats[0].lock) { SNAP._at(g.seats[0].lock); continue; }
        if (SNAP._g().phase === 'clue') { SNAP.tap(g.board.indexOf(g.round.card)); continue; }
      } else SNAP.next();
    }
    return { guard, botTook, botFlag, minB, en, th, enOpt, enBad };
  });
  g = await G();
  assert.equal(g.phase, 'over', 'S11: the game ends');
  assert.equal(g.taken, 24, 'S11: when all 24 Easy cards are taken');
  assert.equal(fin.minB, 8, 'S3b: Easy keeps 8 cards on the board to the last card (decoys once the deck is empty)');
  assert.deepEqual(fin.enBad, [], 'S16 + S19: a Thai round shows the Thai line and no tag; an English round the English draft + "คำแปลอังกฤษยังไม่ผ่านการตรวจ"');
  assert.ok(fin.en === 0 && fin.enOpt === 0 && fin.th > 0, 'S19 off (EN_SHARE 0, owner "ขึ้นเว็บ แต่ปิดโจทย์อังกฤษไว้ก่อน"): every round is Thai, no English card names (' + fin.th + ' Thai rounds)');
  assert.ok(fin.botTook > 0, 'the bots take cards too (S12)');
  const end = await p.evaluate(() => ({ res: document.getElementById('snap-res').textContent, rows: document.querySelectorAll('#snap-rev > div').length,
    pile: document.querySelectorAll('#snap-pile button').length, banner2: !!document.getElementById('snap-banner2') }));
  assert.equal(end.rows, 4, 'S11 + user POV 6: the places of all 4 seats');
  assert.equal(end.pile, g.pile.length, 'user POV 6: my pile of cards');
  assert.ok(!end.banner2, 'S14 V101.593: an Easy game (24 read cards) ends with no sample banner');
  await p.click('#snap-p0');
  assert.ok(await p.$('#snap-pback'), 'user POV 6: tap a pile card to re-read its back');
  assert.ok((await txt('#snap-pback')).includes('ยังไม่ผ่านการตรวจโดยเภสัชกร') === !cards.get(g.pile[0]).reviewed && (await p.$eval('#snap-pchk-ic', (e) => e.dataset.by + '/' + e.dataset.rv)) === cards.get(g.pile[0]).checked.join(' ') + '/' + (cards.get(g.pile[0]).reviewed ? 1 : 0), 'S14: the re-read back carries the badge and the pharmacist line too (person icon instead once a pharmacist read it)');

  // ---- S18 report a wrong card: the end-screen form -------------------------------------------------------------------------------
  assert.ok((await txt('#snap-pback')).includes('บอกคนไข้: '), 'S18h: the re-read back says "บอกคนไข้:"');
  assert.equal(await p.$eval('#snap-p0', (e) => e.dataset.id), myFlag, 'my first card is the one I marked');
  assert.ok((await txt('#snap-p0')).includes('🚩'), 'S18b: a marked card carries 🚩 on its tile');
  assert.ok(fin.botFlag, 'the test marked a card a bot took');
  assert.match(await txt('#snap-flagh'), /^🚩 จดไว้ \(1\)/, 'S18b: marked cards a bot took get their own row "🚩 จดไว้ (n)"');
  assert.equal(await p.$eval('#snap-flagged button', (e) => e.dataset.id), fin.botFlag, 'S18b: … with that card in it');
  await p.evaluate(() => { window.__rep = []; window.__down = false; SNAP._sender((id, d) => { if (window.__down) return Promise.reject({ code: 'unavailable' }); if (window.__rep.some((r) => r.id === id)) return Promise.reject({ code: 'permission-denied' }); window.__rep.push({ id, d: JSON.parse(JSON.stringify(d)) }); return Promise.resolve(); }); });
  assert.equal(await txt('#snap-ropen'), '🚩 แจ้งข้อมูลผิด', 'S18b: the re-read back has "🚩 แจ้งข้อมูลผิด"');
  await p.click('#snap-ropen');
  const form = await p.evaluate(() => ({ parts: [...document.querySelectorAll('#snap-parts button')].map((b) => b.textContent), warn: document.getElementById('snap-rwarn').textContent,
    tmax: document.getElementById('snap-rtext').maxLength, smax: document.getElementById('snap-rsrc').maxLength, off: document.getElementById('snap-rsend').disabled }));
  assert.deepEqual(form.parts, ['คำใบ้ฉลาก', 'ชื่อยา', 'ขนาดยา', 'สิ่งที่บอกคนไข้', 'อื่น ๆ'], 'S18c: the 5 parts');
  assert.ok(form.warn.includes('ห้ามใส่ชื่อหรือข้อมูลคนไข้'), 'S18c: the red line "ห้ามใส่ชื่อหรือข้อมูลคนไข้"');
  assert.equal(form.tmax, 200, 'S18c: the text is at most 200'); assert.equal(form.smax, 120, 'S18c: the source is at most 120');
  assert.ok(form.off, 'S18c: ส่ง is off at first');
  await p.fill('#snap-rtext', 'ขนาดยาไม่ตรงฉลาก');
  assert.ok(await p.$eval('#snap-rsend', (e) => e.disabled), 'S18c: ส่ง stays off until a part is picked');
  await p.click('#snap-part-dose');
  assert.equal(await p.$eval('#snap-part-dose', (e) => e.getAttribute('aria-pressed')), 'true', 'S18c: the picked part lights up');
  assert.equal(await p.$eval('#snap-rtext', (e) => e.value), 'ขนาดยาไม่ตรงฉลาก', 'picking a part keeps the text');
  await p.fill('#snap-rtext', 'abc');
  assert.ok(await p.$eval('#snap-rsend', (e) => e.disabled), 'S18c: ส่ง off with fewer than 4 characters');
  await p.fill('#snap-rtext', '  ขนาดยาบนการ์ดไม่ตรงกับฉลากจริง  ');
  assert.equal(await p.$eval('#snap-rsend', (e) => e.disabled), false, 'S18c: ส่ง on with a part + 4+ characters');
  assert.equal(await txt('#snap-rcount'), '  ขนาดยาบนการ์ดไม่ตรงกับฉลากจริง  '.length + '/200', 'S18c: the live counter');
  await p.fill('#snap-rsrc', 'ฉลากยาในกล่อง');
  const wide = await p.evaluate(() => { const c = document.querySelector('#snapModal .modal-content'); return c.scrollWidth <= c.clientWidth + 1; });
  assert.ok(wide, 'S15 + S18c: the form has no side scroll at 390 px');
  await p.evaluate(() => document.getElementById('snap-pback').scrollIntoView({ block: 'center' })); await shot('report-form');
  await p.click('#snap-rsend'); await p.waitForSelector('#snap-rdone');
  const rep = await p.evaluate(() => window.__rep.slice());
  const dv = await p.evaluate(() => SnapCards.DATA_VER);
  assert.equal(rep.length, 1, 'S18d: one report doc');
  assert.equal(rep[0].id, 'snap_' + myFlag + '_' + dv + '_u1', 'S18d: doc id snap_<cardId>_<dataVer>_<uid>');
  assert.deepEqual(Object.keys(rep[0].d).sort(), ['appVer', 'at', 'cardId', 'dataVer', 'game', 'lv', 'part', 'source', 'status', 'text', 'type', 'uid', 'userId'], 'S18d: exactly the listed fields');
  const rd = rep[0].d;
  assert.ok(rd.type === 'snap_card' && rd.game === 'snap' && rd.cardId === myFlag && rd.dataVer === dv && rd.uid === 'u1' && rd.lv === 1 && rd.status === 'รอดู', 'S18d: type, game, card id, card-data version, uid, level, status รอดู');
  assert.ok(rd.part === 'dose' && rd.text === 'ขนาดยาบนการ์ดไม่ตรงกับฉลากจริง' && rd.source === 'ฉลากยาในกล่อง', 'S18d: part, the trimmed text, the source');
  assert.equal(await txt('#snap-rdone'), '✓ ส่งแล้ว ขอบคุณ · แอดมินจะตรวจ', 'S18f: "✓ ส่งแล้ว ขอบคุณ · แอดมินจะตรวจ"');
  assert.ok((await txt('#snap-p0')).includes('✓'), 'S18f: the tile reads ✓');
  // a second send of the same card (this device forgot): the rules refuse it → "แจ้งการ์ดนี้ไปแล้ว"
  await p.evaluate(() => localStorage.removeItem('snapReported')); await p.click('#snap-p0'); await p.click('#snap-p0');
  await p.click('#snap-ropen'); await p.click('#snap-part-other'); await p.fill('#snap-rtext', 'ส่งซ้ำอีกครั้ง');
  await p.click('#snap-rsend'); await p.waitForSelector('#snap-rdone');
  assert.equal(await txt('#snap-rdone'), '✓ แจ้งการ์ดนี้ไปแล้ว', 'S18e + S18f: a second report of the same card is refused → "แจ้งการ์ดนี้ไปแล้ว"');
  assert.equal((await p.evaluate(() => window.__rep.length)), 1, 'S18e: still one report');
  // the bot's card: offline first → the message, the text stays; then it goes
  const fi = await p.$eval('#snap-flagged button', (e) => e.id);
  await p.click('#' + fi); await p.click('#snap-ropen'); await p.click('#snap-part-clue'); await p.fill('#snap-rtext', 'คำใบ้ไม่ตรงกับยา');
  await p.evaluate(() => { window.__down = true; }); await p.click('#snap-rsend');
  await p.waitForFunction(() => (document.getElementById('snap-rmsg') || {}).textContent === 'ส่งไม่ได้ ลองใหม่อีกครั้ง');
  assert.equal(await p.$eval('#snap-rtext', (e) => e.value), 'คำใบ้ไม่ตรงกับยา', 'S18f: offline → the text stays');
  await p.evaluate(() => { window.__down = false; }); await p.click('#snap-rsend'); await p.waitForSelector('#snap-rdone');
  assert.equal((await p.evaluate(() => window.__rep.map((r) => r.d.cardId))).join(), [myFlag, fin.botFlag].join(), 'S18b + S18d: the bot-taken marked card is reported too');
  await p.click('#snap-p0');
  await H.endRow(t, { key: 'snap' });
  assert.ok(await p.$('#snapModal [data-gtop-end="snap1"], #snapModal [data-gtop="snap1"]'), 'user POV 6: 🏆 Top 5 on the end');
  await shot('end');
  const lp = await t.lastPlay();
  assert.equal(lp.g, 'snap'); assert.equal(lp.mode, 'l1', "S13: mode 'l1'");
  assert.equal(lp.n, 24); assert.equal(lp.score, String(g.scores[0]), 'S13: the score');
  assert.ok(lp.res.includes('r' + g.pile.length) && lp.res.some((x) => /^w\d+$/.test(x)) && lp.res.some((x) => /^p[1-4]$/.test(x)), 'S13: rights, wrongs, place');
  assert.ok(lp.win === 'w' || lp.win === 'l');
  assert.ok(Number(lp.score) <= 36, 'S13: at most 36 (the rules cap)');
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

  // ---- S15 + S19b (V101.594): on an English round every card's English name stays inside its card at 320 / 390 px, Easy and Hard ------
  for (const lv of [1, 3]) for (const w of [320, 390]) {
    await p.setViewportSize({ width: w, height: 844 });
    const over = await p.evaluate((l) => { SNAP.K.set('lv', l); SNAP.K.start(3); const g = SNAP._g(), ids = SnapCards.deck(l).map((c) => c.id), sz = g.board.length, out = [];
      for (let k = 0; k < ids.length; k += sz) { ids.slice(k, k + sz).forEach((id, i) => { g.board[i] = id; }); g.round.card = g.board[0]; g.round.en = true; g.round.enOpt = true; g.phase = 'clue'; SNAP._at(g.round.sharp + 10); SNAP.K.render();
        document.querySelectorAll('#snap-board button.snap-card').forEach((b) => { const s = b.querySelector('span'), br = b.getBoundingClientRect(), sr = s.getBoundingClientRect();
          if (s.lang !== 'en' || s.scrollWidth > b.clientWidth + 1 || sr.left < br.left - 0.5 || sr.right > br.right + 0.5 || sr.bottom > br.bottom + 0.5) out.push(b.dataset.id); }); }
      return out; }, lv);
    assert.deepEqual(over, [], 'S15 + S19b: every English card name fits its card at ' + w + ' px, level ' + lv);
  }
  // Owner 2026-12-26: at ≤320px an English round shows enShort on these four cards, with no mid-word cut. 390px and up keep en.
  // The tap still scores the card id. Thai `short` is not used on an English round and is not edited.
  const EN_SHORT = { 'inh-ster': 'Steroid inhaler', ntg: 'Sublingual GTN', 'ec-pill': 'Morning-after pill', cpm: 'Drowsy antihistamine' };
  const EN_FULL = { 'inh-ster': 'Steroid inhaler (preventer)', ntg: 'Sublingual nitroglycerin', 'ec-pill': 'Emergency contraception', cpm: 'Sedating antihistamine' };
  for (const lv of [1, 3]) for (const w of [320, 390]) {
    await p.setViewportSize({ width: w, height: 844 });
    const face = await p.evaluate((l) => {
      SNAP.K.set('lv', l); SNAP.K.start(4);
      const g = SNAP._g(), want = ['inh-ster', 'ntg', 'ec-pill', 'cpm'];
      const deckIds = SnapCards.deck(l).map((c) => c.id);
      want.forEach((id) => { if (!g.by[id]) g.by[id] = SnapCards.get(id); });
      const ids = want.concat(['para-tab']).concat(deckIds.filter((id) => want.indexOf(id) < 0 && id !== 'para-tab')).slice(0, g.board.length);
      ids.forEach((id, i) => { g.board[i] = id; });
      g.round.card = 'inh-ster'; g.round.en = true; g.round.enOpt = true; g.phase = 'clue';
      SNAP._at(g.round.sharp + 10); SNAP.K.render();
      const rows = [...document.querySelectorAll('#snap-board button.snap-card')].filter((b) => want.concat(['para-tab']).indexOf(b.dataset.id) >= 0).map((b) => {
        const s = b.querySelector('span'), text = s.textContent, node = s.firstChild;
        let cut = text.indexOf('\u00ad') >= 0 ? 'shy' : '';
        if (node && node.nodeType === 3) text.split(/\s+/).forEach((word) => {
          const at = text.indexOf(word); if (at < 0 || !word) return;
          const range = document.createRange(); range.setStart(node, at); range.setEnd(node, at + word.length);
          const rects = range.getClientRects(), parts = word.split('-').filter(Boolean).length || 1;
          if (rects.length > parts) cut = cut || ('mid:' + word);
        });
        const br = b.getBoundingClientRect(), sr = s.getBoundingClientRect();
        if (s.scrollWidth > b.clientWidth + 1 || sr.left < br.left - 1 || sr.right > br.right + 1 || sr.bottom > br.bottom + 1) cut = cut || 'clip';
        return { id: b.dataset.id, text, cut };
      });
      g.round.en = false; g.round.enOpt = false; SNAP.K.render();
      const thai = [...document.querySelectorAll('#snap-board button.snap-card')].filter((b) => want.indexOf(b.dataset.id) >= 0).map((b) => b.dataset.id + '=' + b.querySelector('span').textContent);
      g.round.en = true; g.round.enOpt = true; SNAP.K.render();
      const before = g.seats[0].score, slot = g.board.indexOf('inh-ster');
      SNAP.tap(slot);
      const after = SNAP._g();
      return { rows, scored: after.last && after.last.id, score: after.seats[0].score, before, phase: after.phase, thai };
    }, lv);
    const expect = w <= 320 ? EN_SHORT : EN_FULL;
    for (const id of Object.keys(expect)) {
      const row = face.rows.find((r) => r.id === id);
      assert.ok(row, id + ' is on the English board at ' + w + ' px, level ' + lv);
      assert.equal(row.text, expect[id], id + ' English face at ' + w + ' px, level ' + lv);
      if (w <= 320) assert.equal(row.cut, '', id + ' is not cut mid-word at 320 px, level ' + lv + ' (' + row.cut + ')');
    }
    const para = face.rows.find((r) => r.id === 'para-tab');
    assert.equal(para && para.text, 'Paracetamol tablet', 'a card with no enShort keeps its full English name at ' + w + ' px');
    assert.equal(face.scored, 'inh-ster', 'the scored answer stays the card id at ' + w + ' px, level ' + lv);
    assert.equal(face.score, face.before + 1, 'a right tap still scores +1 at ' + w + ' px, level ' + lv);
    assert.equal(face.phase, 'back', 'a right tap still opens the card back');
    assert.deepEqual(face.thai.sort(), ['cpm=แก้แพ้ ง่วง', 'ec-pill=ยาคุมฉุกเฉิน', 'inh-ster=สูดพ่น ป้องกัน', 'ntg=อมใต้ลิ้น'], 'a Thai round still shows the Thai short name at ' + w + ' px');
    await shot('en-' + (lv === 1 ? 'easy' : 'hard') + '-' + w);
  }
  await p.setViewportSize({ width: 390, height: 844 });

  // ---- 🥄🥄🥄 Hard deals 36 (the 12 special cards too, abx-dry with its pair metro); a special card's back with the badge at 390 px ------
  await p.evaluate(() => { SNAP.K.set('lv', 3); SNAP.K.start(5); });
  g = await G();
  assert.equal(g.total, 36, 'S2: Hard deals 36'); assert.equal(await txt('#snap-k'), '🃏 Card 1 / 36', 'S11: round x / 36 on Hard');
  const hard = await p.evaluate(() => {
    const seen = [];
    for (let i = 0; i < 60; i++) {
      const g = SNAP._g(); if (g.phase !== 'clue') { SNAP.next(); continue; }
      seen.push(...g.board.filter(Boolean));
      SNAP._at(Math.max(g.round.sharp, g.seats[0].lock) + 10);
      if (SnapCards.get(g.round.card).special) { SNAP.tap(g.board.indexOf(g.round.card)); return { id: g.round.card, seen }; }
      SNAP.tap(g.board.indexOf(g.round.card)); SNAP.next();
    }
    return { id: null, seen };
  });
  assert.ok(hard.id, 'S2: a special card is dealt on Hard');
  assert.ok(hard.seen.every((id) => cards.deck(3).some((c) => c.id === id)), 'S2: the Hard board holds only Hard cards (V101.594: every card, abx-dry with ★ metro)');
  assert.equal((await G()).phase, 'back');
  assert.equal(await p.$eval('#snap-bnote-ic', (e) => e.dataset.by), 'grok gpt', 'S14: a special card back has the badge too');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.$eval('#snap-frame', (e) => e.scrollIntoView({ block: 'center' }));
  await shot('badge-back-390');
  // card 23 insulin: Grok and GPT did not agree, Claude ruled → the badge adds the cloud ✓ (C1), the new clue, at 390 px
  const ins = await p.evaluate(() => {
    for (let i = 0; i < 80; i++) {
      const g = SNAP._g(); if (g.phase !== 'clue') { SNAP.next(); continue; }
      SNAP._at(Math.max(g.round.sharp, g.seats[0].lock) + 10);
      const id = g.round.card; SNAP.tap(g.board.indexOf(id));
      if (id === 'insulin') return id;
      SNAP.next();
    }
    return null;
  });
  assert.equal(ins, 'insulin', 'S2: card 23 insulin (Claude ruled) is dealt');
  const ib = await p.$eval('#snap-bnote-ic', (e) => ({ by: e.dataset.by, rv: e.dataset.rv, svg: e.querySelectorAll('svg').length, title: e.title }));
  assert.ok(ib.by === 'grok gpt claude' && ib.rv === '1' && ib.svg === 4, 'S14: a Claude-ruled card the pharmacist read (insulin, V101.570) = ✓ + rocket + three dots + cloud + person ' + JSON.stringify(ib));
  assert.ok(!(await txt('#snap-bnote')).includes('ยังไม่ผ่านการตรวจโดยเภสัชกร'), 'S14: insulin (pharmacist read) drops "ยังไม่ผ่านการตรวจโดยเภสัชกร"');
  assert.ok(ib.title.includes('3'), 'S14: the hover counts 3 AI models');
  assert.ok(!/grok|gpt|openai|xai|claude|anthropic/i.test(await txt('#snap-back')), 'S14: still no model name as text');
  await p.$eval('#snap-frame', (e) => e.scrollIntoView({ block: 'center' }));
  await shot('insulin-badge-390');

  // ---- S4a: the same seed deals the same order card after card (one shared seed = one order for everyone) ---------------------------
  {
    const run = () => p.evaluate(() => {
      SNAP.K.set('lv', 1); SNAP.K.start(21); const out = [];
      for (let i = 0; i < 4; i++) { const g = SNAP._g(); g.seats.forEach((s) => { s.plan = null; }); out.push([...document.querySelectorAll('#snap-board .snap-card')].map((x) => x.dataset.id || null).join()); SNAP._at(g.round.sharp + 10); SNAP.tap(g.board.indexOf(g.round.card)); SNAP.next(); }
      return out;
    });
    const a = await run(), b = await run();
    assert.deepEqual(a, b, 'S4a: the same seed → the same order on every card');
    assert.equal(new Set(a).size, 4, 'S4a: a new order every card');
    await p.evaluate(() => { SNAP.K.set('lv', 3); SNAP.K.start(5); });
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
